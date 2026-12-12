import { Component, EventEmitter, Input, OnInit, Output, SimpleChanges } from '@angular/core';
import { GameService } from '../services/game-session.service';
import { GameState } from 'src/assets/game-state';
import { WritePromptComponent } from 'src/write-prompt/write-prompt.component';
import { AdventureComponent } from 'src/adventure/adventure.component';
import { ActivePlayerSession } from 'src/assets/active-player-session';
import { ActiveGameStateSession } from 'src/assets/active-game-state-session';
import { LocationComponent } from 'src/location/location.component';
import { FinaleComponent } from 'src/finale/finale.component';
import { GameSessionDisplay } from 'src/assets/game-session-display';
import { WinState } from 'src/assets/win-state';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { QrCodeComponent } from 'ng-qrcode';
import { MusicService } from 'src/services/music.service';
import { TimerService } from 'src/services/timer.service';
import { TimerComponent } from 'src/timer/timer.component';
import { PlayerProgressComponent } from 'src/player-progress/player-progress.component';
import { CollaborativeTextComponent } from 'src/collaborative-text/collaborative-text.component';
import { CollaborativeMode, CollaborativeTextPhaseInfo, PhaseType } from 'src/assets/collaborative-text-phase-info';
import { GameBoard } from 'src/assets/game-board';
import { PlayerTraitsSummaryComponent } from 'src/player-traits-summary/player-traits-summary.component';

@Component({
    selector: 'game-state-manager',
    templateUrl: './game-state-manager.component.html',
    styleUrl: './game-state-manager.style.scss',
    imports: [WritePromptComponent, AdventureComponent, LocationComponent, FinaleComponent, MatCardModule, MatButtonModule, MatIconModule, QrCodeComponent, TimerComponent, PlayerProgressComponent, CollaborativeTextComponent, PlayerTraitsSummaryComponent]
})
export class GameStateManagerComponent implements OnInit {
  @Input() gameCode: string = "";
  gameState: GameState = GameState.INIT;
  activePlayerSession: ActivePlayerSession = new ActivePlayerSession();
  activeGameStateSession: ActiveGameStateSession = new ActiveGameStateSession();
  // What app-player-progress shows: players ready to write before the write timer starts, otherwise
  // players done with the current game state (see updatePlayerProgress)
  playerProgressFlags: Map<string, boolean> = new Map();
  playerProgressLabel = 'completed';
  didWeSucceed: boolean = false;
  gameSessionDisplay: GameSessionDisplay = new GameSessionDisplay();
  totalPointsTowardsVictory: number = 0;
  qrCodeUrl: string = '';
  roundNumber: number = 1;
  winState: WinState = new WinState();
  collaborativeTextPhaseInfo: CollaborativeTextPhaseInfo | null = null;
  gameBoard: GameBoard | null = null;
  @Output() gameSessionCreated = new EventEmitter<boolean>();
  
  // Music toggle properties
  isMusicEnabled: boolean = true;
  private currentMusicTrack: string = '';
  
  // Timer properties
  private previousGameState: GameState = GameState.INIT;
  
  setNewGame(gameSessionCreated: boolean) {
    this.gameSessionCreated.emit(gameSessionCreated);
    this.gameState = GameState.INIT;
    this.activePlayerSession = new ActivePlayerSession();
    this.activeGameStateSession = new ActiveGameStateSession();
    this.updatePlayerProgress();
    this.didWeSucceed = false;
  }

  constructor(
    private gameService: GameService,
    private musicService: MusicService,
    private timerService: TimerService
  ) {}

  // The ready flags only matter until startTimer flips; after that (and in every game state without a
  // write timer, where nobody has a ready flag) the bubbles track who is done.
  private updatePlayerProgress() {
    const readyToWrite = new Map(Object.entries(this.activePlayerSession?.isPlayerReadyToWrite ?? {}));
    const anyoneReady = [...readyToWrite.values()].some(ready => ready);
    if (!this.activePlayerSession?.startTimer && anyoneReady) {
      this.playerProgressFlags = readyToWrite;
      this.playerProgressLabel = 'are ready';
    } else {
      this.playerProgressFlags = this.activeGameStateSession.isPlayerDone;
      this.playerProgressLabel = 'completed';
    }
  }

  ngOnInit() {
    this.loadGameSessionDisplay();
    this.setupBackgroundMusic();
    this.qrCodeUrl = `https://nowhere-player-client-556057816518.us-east4.run.app/game/${this.gameCode}`;
    // Load initial phase info
    this.loadCollaborativeTextPhaseInfo();
    this.gameService.listenForGameStateChanges(this.gameCode)
      .subscribe((newState) => {
      const previousGameState = this.gameState;
      this.gameState = newState.gameState as unknown as GameState;
      this.activePlayerSession = newState.activePlayerSession as unknown as ActivePlayerSession;

      const rawIsPlayerDone = newState.activeGameStateSession.isPlayerDone;
      this.activeGameStateSession = new ActiveGameStateSession();
      this.activeGameStateSession.isPlayerDone = new Map(Object.entries(rawIsPlayerDone));
      this.updatePlayerProgress();
      this.didWeSucceed = newState.didWeSucceed;
      this.totalPointsTowardsVictory = newState.totalPointsTowardsVictory ?? 0;
      this.gameBoard = newState.gameBoard as unknown as GameBoard;
      this.roundNumber = newState.roundNumber as unknown as number;
      console.log('New game state received:', this.gameState);
      
      // Check if game state changed and reset timer if needed
      if (previousGameState !== this.gameState) {
        this.previousGameState = previousGameState;
        console.log('Game state changed from', previousGameState, 'to', this.gameState);
        // Timer will automatically reset when the component re-renders with new duration
        // Load phase info when game state changes
        this.loadCollaborativeTextPhaseInfo();
      }
      
      // Load victory state when entering write endings phase
      if (this.isGameInWriteEndingsPhase() && previousGameState !== this.gameState) {
        this.loadVictoryState();
      }
      
      this.updateBackgroundMusic();
      
      // Subscribe to music state
      this.musicService.isMusicEnabled$.subscribe(enabled => {
        this.isMusicEnabled = enabled;
      });
      });
  }

  public loadCollaborativeTextPhaseInfo() {
    if (!this.gameCode) return;
    
    this.gameService.getCollaborativeTextPhaseInfo(this.gameCode).subscribe({
      next: (phaseInfo: CollaborativeTextPhaseInfo) => {
        this.collaborativeTextPhaseInfo = phaseInfo;
      },
      error: (error) => {
        console.error('Error loading collaborative text phase info:', error);
        this.collaborativeTextPhaseInfo = null;
      }
    });
  }

  // Preamble text comes from the backend's phase info (built from the map's display text there)
  getInstructionDisplay() {
    return this.collaborativeTextPhaseInfo?.phaseInstructions ?? '';
  }

  getGameSessionDisplay() {
    return this.collaborativeTextPhaseInfo?.phaseQuestion ?? '';
  }

  // Loaded once: the welcome screen's map name, plus the older-mode screens' display text
  loadGameSessionDisplay() {
    if (!this.gameCode) return;

    this.gameService.getGameSessionDisplay(this.gameCode)
      .subscribe({
        next: (display: GameSessionDisplay) => {
          this.gameSessionDisplay = display ?? new GameSessionDisplay();
        },
        error: (error: any) => {
          console.error('Error loading game session display', error);
        },
      });
  }

  isGameInitialized() {
    return this.gameState === GameState.INIT;
  }

  isGameInLocationSelectPhase() {
    return this.gameState === GameState.LOCATION_SELECT
    || this.gameState === GameState.LOCATION_SELECT_AGAIN
  }

  isGameInWritingPhase() {
    return this.gameState === GameState.WRITE_PROMPTS 
    || this.gameState === GameState.WRITE_OPTIONS 
    || this.gameState === GameState.WRITE_PROMPTS_AGAIN 
    || this.gameState === GameState.WRITE_OPTIONS_AGAIN;
  }

  isGameInPreamblePhase() {
    return this.gameState === GameState.PREAMBLE || this.gameState === GameState.PREAMBLE_AGAIN 
    || this.gameState === GameState.ENDING_PREAMBLE || this.gameState === GameState.EPILOGUE_PREAMBLE;
  }

  isGameInSecondPhase() {
    return this.gameState === GameState.WRITE_PROMPTS_AGAIN;
  }

  isGameInWriteEndingsPhase() {
    return this.gameState === GameState.WRITE_ENDINGS;
  }

  isGameInAdventurePhase() {
    return this.gameState === GameState.ROUND1
      || this.gameState === GameState.ROUND2;
  }

  isGameInRitualPhase() {
    return this.gameState === GameState.RITUAL;
  }

  isGameInEndingPhase() {
    return this.gameState === GameState.ENDING;
  }

  isGameInFinalePhase() {
    return this.gameState === GameState.FINALE;
  }

  isGameInCollaborativeTextPhase() {
    // Check if we're in any collaborative text phase (submission, voting, or winning)
    return (this.collaborativeTextPhaseInfo?.phaseType === PhaseType.SUBMISSION ||
           this.collaborativeTextPhaseInfo?.phaseType === PhaseType.VOTING ||
           this.collaborativeTextPhaseInfo?.phaseType === PhaseType.WINNING)
           && this.gameState !== GameState.INIT && this.gameState !== GameState.ENDING && !this.isGameInPreamblePhase();
  }

  isGameInFearQuestions() {
    return this.gameState === GameState.WHAT_DO_WE_FEAR || this.gameState === GameState.WHAT_DO_WE_FEAR_VOTE || this.gameState === GameState.WHAT_DO_WE_FEAR_VOTE_WINNER
    || this.gameState === GameState.WHAT_IS_COMING || this.gameState === GameState.WHAT_IS_COMING_VOTE || this.gameState === GameState.WHAT_IS_COMING_VOTE_WINNER;
  }

  isGameInCollaborativeTextWritingPhase() {
    return this.collaborativeTextPhaseInfo?.phaseType === PhaseType.SUBMISSION ||
           this.gameState === GameState.WRITE_ENDING_TEXT;
  }

  isGameInLocationCreationPhase() {
    return this.gameState === GameState.WHERE_CAN_WE_GO || this.gameState === GameState.WHAT_OCCUPATIONS_ARE_THERE;
  }

  isGameInWriteEndingTextPhase() {
    return this.gameState === GameState.WRITE_ENDING_TEXT;
  }

  isGameInCampfirePhase() {
    return this.gameState === GameState.CAMPFIRE || this.gameState === GameState.CAMPFIRE_WINNERS;
  }

  getTimerDuration(): number {
    if (this.gameState === GameState.WHAT_DO_WE_FEAR || this.gameState === GameState.WHAT_ARE_WE_CAPABLE_OF) {
      return 90;
    }
    if ((this.isGameInWritingPhase() || this.isGameInLocationCreationPhase() || this.isGameInWriteEndingsPhase() || this.isGameInWriteEpiloguesPhase())) {
      return 180; // 3 minutes for writing, location creation, and ending text phases
    } else if (this.isGameInCollaborativeTextWritingPhase()) {
      if (this.collaborativeTextPhaseInfo?.collaborativeMode === CollaborativeMode.RAPID_FIRE) {
        return 60;
      }
      if (this.collaborativeTextPhaseInfo?.collaborativeMode === CollaborativeMode.SHARE_TEXT) {
        return 90;
      }
    }
    return 150;
  }
  isGameInWriteEpiloguesPhase() {
    return this.gameState === GameState.WRITE_EPILOGUES;
  }

  getInnerTimerDuration(): number | null {
    if (!this.isGameInShareTextCollaborativeWritingPhase()) {
      return null;
    }
    return this.isGameInWriteEpiloguesPhase() ? 90 : 60; // extra 30s during epilogue writing
  }

  toggleMusic(): void {
    this.musicService.toggleMusic();
  }

  private setupBackgroundMusic() {
    this.updateBackgroundMusic();
  }

  private updateBackgroundMusic() {
    const track = this.getMusicTrackForGameState();
    if (track && track !== this.currentMusicTrack) {
      this.musicService.playMusicTrack(track);
      this.currentMusicTrack = track;
    }
  }

  private getMusicTrackForGameState(): string {
    // Play epilogue music for SUCCESS or DESTROYED states
    if ((this.winState && (this.winState.state === 'SUCCESS' || this.winState.state === 'DESTROYED'))
       || (this.roundNumber === 4 && this.isGameInCampfirePhase())
      || this.gameState === GameState.ENDING  
    ) {
      return 'Nowhere_Epilogue_Loop_V1.wav';
    }

    if (this.isGameInRitualPhase() || this.isGameInFearQuestions() || (this.roundNumber === 4 && !this.isGameInCampfirePhase())
      || (this.gameState === GameState.PREAMBLE_AGAIN && this.roundNumber == 1) 
      || this.gameState === GameState.ENDING_PREAMBLE
    ) {
      return 'Ritual_TestLoop.wav';
    }
    
    if (this.isGameInitialized() 
      || this.isGameInLocationSelectPhase() 
      || this.gameState === GameState.ROUND1
      || this.isStoryOverDungeonMode()
      || (this.isGameInVotingOrWinningPhase() && this.roundNumber < 2 && this.gameState !== GameState.LOCATION_VOTING)
    ) {
      return 'JustTryYourBest_NoTension.wav';
    }
    
    if (this.isGameInWritingPhase() 
      || this.isGameInWriteEndingsPhase() 
      || (this.isGameInCollaborativeTextWritingPhase() 
      && !this.isGameInFearQuestions())
      || this.isGameInLocationCreationPhase()) {
      return 'FolkSoundscape_1.wav';
    }

    if (this.gameState === GameState.ROUND2 || this.isGameInEndingPhase() || this.isGameInFinalePhase() 
      || (this.isGameInVotingOrWinningPhase() && this.roundNumber == 2)) {
      return 'JustTryYourBest_TensionTail_BanjoTag.wav';
    }
    return '';
  }

  private isGameInVotingOrWinningPhase(): boolean {
    return this.collaborativeTextPhaseInfo?.phaseType === PhaseType.VOTING 
    || this.collaborativeTextPhaseInfo?.phaseType === PhaseType.WINNING;
  }

  private isStoryOverDungeonMode(): boolean {
    return this.gameState == GameState.MAKE_CHOICE_WINNER;
  }

  nextGamePhase() {
    this.gameService.nextGamePhase(this.gameCode);
  }

  private loadVictoryState() {
    this.gameService.getVictory(this.gameCode)
      .subscribe({
        next: (winState: WinState) => {
          console.log('Victory state loaded:', winState);
          this.winState = winState;
          // Update music after loading victory state
          this.updateBackgroundMusic();
        },
        error: (error: any) => {
          console.error('Error loading victory state', error);
        }
      });
  }

  isGameInShareTextCollaborativeWritingPhase(): boolean {
    return this.isGameInCollaborativeTextWritingPhase()
        && this.collaborativeTextPhaseInfo?.collaborativeMode === CollaborativeMode.SHARE_TEXT;
  }

  onContributionPhaseTimerComplete() {
    this.timerService.setWriteTimerDone(this.gameCode).subscribe({
      next: (response) => console.log('writeTimerDone set', response),
      error: (error) => console.error('Error setting writeTimerDone:', error)
    });
  }

  onTimerComplete() {
    console.log(`Timer completed for game phase: ${this.gameState}`);

    if (this.isGameInShareTextCollaborativeWritingPhase()) {
      this.timerService.setContributionPhaseActive(this.gameCode).subscribe({
        next: (response) => console.log('contributionPhaseActive set', response),
        error: (error) => console.error('Error setting contributionPhaseActive:', error)
      });
    } else if (this.isGameInWritingPhase()
      || this.isGameInLocationCreationPhase()
      || this.isGameInWriteEndingsPhase()
      || this.isGameInCollaborativeTextWritingPhase()
    ) {
      this.timerService.setWriteTimerDone(this.gameCode).subscribe({
        next: (response) => console.log('writeTimerDone set', response),
        error: (error) => console.error('Error setting writeTimerDone:', error)
      });
    } else {
      this.timerService.onTimerComplete(this.gameCode).subscribe({
        next: (response) => console.log('Game phase advanced', response),
        error: (error) => console.error('Error advancing game phase:', error)
      });
    }
  }
}