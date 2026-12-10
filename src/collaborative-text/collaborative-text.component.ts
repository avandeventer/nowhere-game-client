import { Component, Input, OnInit, OnChanges, OnDestroy, SimpleChanges, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game-session.service';
import { GameState } from '../assets/game-state';
import { TextSubmission } from '../assets/collaborative-text-phase';
import { CollaborativeTextPhaseInfo, CollaborativeMode, PhaseType } from '../assets/collaborative-text-phase-info';
import { StoryComponent } from '../story/story.component';
import { LocationDisplayComponent } from '../location-display/location-display.component';
import { GameBoard } from '../assets/game-board';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-collaborative-text',
  standalone: true,
  imports: [CommonModule, StoryComponent, MatCardModule, MatIconModule, LocationDisplayComponent],
  templateUrl: './collaborative-text.component.html',
  styleUrl: './collaborative-text.component.scss'
})
export class CollaborativeTextComponent implements OnInit, OnChanges, OnDestroy {
  /** The panel fades in this long after it appears (or re-enters a writing phase)... */
  private static readonly REVEAL_DELAY_MS = 1000;
  /** ...over the length of the .collaborative-text-wrapper transition in the SCSS. */
  private static readonly REVEAL_TRANSITION_MS = 500;

  @Input() gameCode: string = '';
  @Input() gameState: GameState = GameState.WHERE_ARE_WE;
  @Input() phaseInfo: CollaborativeTextPhaseInfo | null = null;
  @Input() gameBoard: GameBoard | null = null;
  @Input() outcomeDisplay: string[] = [];
  @Output() winningSubmissionLoaded = new EventEmitter<void>();

  winningSubmissions: TextSubmission[] = [];
  storyLoading = false;
  submissionsLoading = false;
  isAnimating = false;
  currentDisplayText = '';
  displayIndex = 0;
  showDisplay = false;
  favorEntity: string = 'the Entity';
  private hasLoadedWinningSubmission = false;
  private revealTimer?: ReturnType<typeof setTimeout>;
  private animationTimer?: ReturnType<typeof setTimeout>;
  /** When the panel is fully faded in; typing waits until then so it isn't spent while invisible. */
  private visibleAt = 0;

  constructor(private gameService: GameService) {
    // Scheduled here rather than in ngOnInit because the first ngOnChanges runs before ngOnInit and
    // can already start the typing animation, which needs visibleAt.
    this.scheduleReveal();
  }

  ngOnInit() {
    // The first ngOnChanges has usually loaded the winner already; loading it twice used to run two
    // typing animations over the same text at once, so it finished in half the time.
    if (this.isWinningPhase() && !this.hasLoadedWinningSubmission) {
      this.loadWinningSubmission();
    }
  }

  ngOnDestroy() {
    clearTimeout(this.revealTimer);
    this.stopTextAnimation();
  }

  private scheduleReveal() {
    this.showDisplay = false;
    clearTimeout(this.revealTimer);
    this.revealTimer = setTimeout(() => {
      this.showDisplay = true;
    }, CollaborativeTextComponent.REVEAL_DELAY_MS);
    this.visibleAt = Date.now() + CollaborativeTextComponent.REVEAL_DELAY_MS + CollaborativeTextComponent.REVEAL_TRANSITION_MS;
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['gameState']) {
      this.hasLoadedWinningSubmission = false;
      this.storyLoading = true;
      this.submissionsLoading = true;
      if (this.isWinningPhase()) {
        this.loadWinningSubmission();
      }
    }

    // Check if phaseInfo changed to a winning phase (but avoid reloading if we just loaded it)
    if (changes['phaseInfo'] && this.isWinningPhase()) {
      const previousPhaseInfo = changes['phaseInfo'].previousValue as CollaborativeTextPhaseInfo | null;
      
      // Only load if phaseInfo changed from non-winning to winning, or if it's the first time
      // and we haven't already loaded it in this change cycle
      if ((!previousPhaseInfo || previousPhaseInfo.phaseType !== PhaseType.WINNING) 
          && !this.hasLoadedWinningSubmission) {
        this.loadWinningSubmission();
      }
    }

    if (changes['phaseInfo']) {
      this.storyLoading = false;
    }

    // Trigger animation when phaseInfo changes from non-writing to writing phase
    // This handles both gameState transitions and phaseInfo-only updates
    if (changes['phaseInfo']) {
      const previousPhaseInfo: CollaborativeTextPhaseInfo | null 
        = changes['phaseInfo']?.previousValue as CollaborativeTextPhaseInfo | null;
      const isNowWritingPhase = this.isCollaborativeTextWritingPhase();
      const wasWritingPhase = previousPhaseInfo?.phaseType === PhaseType.SUBMISSION;
      
      // Only animate if transitioning into a writing phase (not already in one)
      if (isNowWritingPhase && !wasWritingPhase) {
        this.scheduleReveal();
      }
    }
  }

  private loadWinningSubmission() {
    if (this.isWinningPhase()) {
      this.hasLoadedWinningSubmission = true;
      this.gameService.getWinningSubmission(this.gameCode).subscribe({
        next: (submissions) => {
          this.winningSubmissions = submissions;
          // For WHAT_WILL_BECOME_OF_US, don't display the text - keep it secret
          if (!this.isSecretWinningPhase()) {
            this.startTextAnimation();
          }
          
          console.log('Winning submission loaded');
          this.winningSubmissionLoaded.emit();
        },
        error: (error) => {
          console.error('Error loading winning submissions:', error);
          this.hasLoadedWinningSubmission = false; // Reset on error so it can retry
        }
      });
    } else {
      this.stopTextAnimation();
      this.winningSubmissions = [];
      this.currentDisplayText = '';
      this.displayIndex = 0;
      this.hasLoadedWinningSubmission = false;
    }
  }

  isCampfireMode(): boolean {
    return this.gameState === GameState.CAMPFIRE || this.gameState === GameState.CAMPFIRE_WINNERS;
  }


  isInMultipleWinnersPhase(): boolean {
    return this.gameState === GameState.WHAT_ARE_WE_CAPABLE_OF_VOTE_WINNERS || this.gameState === GameState.HOW_DOES_THIS_RESOLVE_WINNERS || this.gameState === GameState.WHAT_CAN_WE_TRY_WINNERS;
  }

  isMakeChoicePhase(): boolean {
    return this.gameState === GameState.MAKE_CHOICE 
    || this.gameState === GameState.MAKE_CHOICE_VOTING 
    || this.gameState === GameState.MAKE_CHOICE_WINNER 
    || this.gameState === GameState.MAKE_OUTCOME_CHOICE_VOTING 
    || this.gameState === GameState.MAKE_OUTCOME_CHOICE_WINNER
    || this.gameState === GameState.LOCATION_OPTION_MAKE_CHOICE_VOTING
    || this.gameState === GameState.LOCATION_OPTION_MAKE_CHOICE_WINNER
    || this.gameState === GameState.ACCEPT_PARTNER_CHOICE_VOTING
    || this.gameState === GameState.ACCEPT_PARTNER_CHOICE_WINNER
    || this.gameState === GameState.MAKE_PARTNER_CHOICE_VOTING
    || this.gameState === GameState.MAKE_PARTNER_CHOICE_WINNER
    // Its storyToIterateOn is a synthetic central story built from the ending description
    || this.gameState === GameState.DEFINING_TRAITS_VOTING;
  }

  isWinningPhase(): boolean {
    return this.phaseInfo?.phaseType === PhaseType.WINNING;
  }

  isSecretWinningPhase(): boolean {
    return this.gameState === GameState.WHAT_WILL_BECOME_OF_US_VOTE_WINNER || this.gameState === GameState.HOW_DOES_THIS_RESOLVE_WINNERS;
  }

  private startTextAnimation() {
    // Only one animation at a time: a reload (or a second response) restarts it instead of
    // running a second animation alongside the first.
    this.stopTextAnimation();
    if (this.winningSubmissions.length === 0) return;

    this.isAnimating = true;
    this.currentDisplayText = '';
    this.displayIndex = 0;

    const start = () => {
      // For WHAT_ARE_WE_CAPABLE_OF, show all submissions
      if (this.gameState === GameState.WHAT_ARE_WE_CAPABLE_OF_VOTE_WINNERS) {
        this.animateMultipleSubmissions();
      } else {
        // For other phases, show the single submission
        this.animateSingleSubmission(this.winningSubmissions[0]);
      }
    };
    this.animationTimer = setTimeout(start, Math.max(0, this.visibleAt - Date.now()));
  }

  private stopTextAnimation() {
    clearTimeout(this.animationTimer);
    this.animationTimer = undefined;
    this.isAnimating = false;
  }

  private animateSingleSubmission(submission: TextSubmission) {
    const textAdditions = submission.additions;
    
    const animateNextWord = () => {
      if (this.displayIndex < textAdditions.length) {
        this.currentDisplayText += (this.displayIndex > 0 ? ' ' : '') + textAdditions[this.displayIndex].addedText;
        this.displayIndex++;
        this.animationTimer = setTimeout(animateNextWord, 200); // 200ms delay between additions
      } else {
        this.isAnimating = false;
      }
    };

    animateNextWord();
  }

  private animateMultipleSubmissions() {
    let currentSubmissionIndex = 0;
    
    const animateNextSubmission = () => {
      if (currentSubmissionIndex < this.winningSubmissions.length) {
        const submission = this.winningSubmissions[currentSubmissionIndex];
        this.currentDisplayText = submission.currentText;
        currentSubmissionIndex++;
        
        if (currentSubmissionIndex < this.winningSubmissions.length) {
          this.animationTimer = setTimeout(animateNextSubmission, 1000); // 1 second delay between submissions
        } else {
          this.isAnimating = false;
        }
      }
    };

    animateNextSubmission();
  }

  getPhaseQuestion(): string {
    if (this.phaseInfo) {
      return this.phaseInfo.phaseQuestion;
    }
    return '';
  }

  getPhaseInstruction(): string {
    if (this.phaseInfo) {
      return this.phaseInfo.phaseInstructions;
    }
    
    return 'The winning submission is...';
  }

  getCollaborativeModeLabel(): string {
    if (this.phaseInfo?.collaborativeMode === CollaborativeMode.RAPID_FIRE) {
      return 'RAPID FIRE';
    } else if (this.phaseInfo?.collaborativeMode === CollaborativeMode.SHARE_TEXT) {
      return 'COLLABORATIVE MODE';
    }
    return '';
  }

  isLocationVotingPhase(): boolean {
    return this.gameState === GameState.LOCATION_VOTING || this.gameState === GameState.LOCATION_WINNING;
  }

  isCollaborativeTextWritingPhase(): boolean {
    return this.phaseInfo?.phaseType === PhaseType.SUBMISSION;
  }

  isWideContentLayout(): boolean {
    const hasLocationVotingFork = this.isLocationVotingPhase() && !!this.phaseInfo?.locationVotingSubmissions?.length;
    const hasMultipleWinnersGrid = this.isWinningPhase() && this.winningSubmissions.length > 0
      && !this.isSecretWinningPhase() && this.isInMultipleWinnersPhase();
    return hasLocationVotingFork || hasMultipleWinnersGrid;
  }
}
