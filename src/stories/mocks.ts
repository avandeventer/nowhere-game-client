// Stand-ins for the services the TV screens call, so stories render from fixtures and never touch
// Firestore, the backend, or the speakers. Each story passes in the data it wants returned.
import { HttpClient } from '@angular/common/http';
import { Provider } from '@angular/core';
import { BehaviorSubject, of } from 'rxjs';
import { ActivePlayerSession } from 'src/assets/active-player-session';
import { TextSubmission } from 'src/assets/collaborative-text-phase';
import { CollaborativeTextPhaseInfo } from 'src/assets/collaborative-text-phase-info';
import { GameBoard } from 'src/assets/game-board';
import { GameSessionDisplay } from 'src/assets/game-session-display';
import { GameState } from 'src/assets/game-state';
import { Player } from 'src/assets/player';
import { WinState } from 'src/assets/win-state';
import { GameService } from 'src/services/game-session.service';
import { MusicService } from 'src/services/music.service';
import { TimerService } from 'src/services/timer.service';
import { activePlayerSession, gameSessionDisplay, players as defaultPlayers } from './fixtures';

const log = (service: string, name: string) => (...args: unknown[]) => console.log(`[mock ${service}] ${name}`, ...args);

export interface GameServiceData {
  /** What the Firestore listener reports. Only GameStateManagerComponent reads these. */
  gameState?: GameState;
  roundNumber?: number;
  activePlayerSession?: ActivePlayerSession;
  /** authorId -> done, in the plain-object form Firestore delivers (see playersDone()). */
  isPlayerDone?: Record<string, boolean>;
  gameBoard?: GameBoard | null;
  /** HTTP endpoints. */
  phaseInfo?: CollaborativeTextPhaseInfo | null;
  winningSubmissions?: TextSubmission[];
  players?: Player[];
  display?: GameSessionDisplay;
  winState?: WinState;
}

export function provideMockGameService(data: GameServiceData = {}): Provider {
  const mock: Partial<Record<keyof GameService, unknown>> = {
    // `of` emits once and completes, which is the "one Firestore snapshot" the screen needs.
    listenForGameStateChanges: () =>
      of({
        gameState: data.gameState ?? GameState.INIT,
        didWeSucceed: false,
        activePlayerSession: data.activePlayerSession ?? activePlayerSession(),
        activeGameStateSession: { isPlayerDone: data.isPlayerDone ?? {} },
        totalPointsTowardsVictory: 0,
        gameBoard: data.gameBoard ?? null,
        roundNumber: data.roundNumber ?? 1,
      }),
    getCollaborativeTextPhaseInfo: () => of(data.phaseInfo ?? null),
    getWinningSubmission: () => of(data.winningSubmissions ?? []),
    getPlayers: () => of(data.players ?? defaultPlayers),
    getGameSessionDisplay: () => of(data.display ?? gameSessionDisplay),
    getVictory: () => of(data.winState ?? new WinState()),
    getGameBoard: () => of(data.gameBoard ?? null),
    nextGamePhase: log('GameService', 'nextGamePhase'),
  };
  return { provide: GameService, useValue: mock };
}

/** No audio in Storybook: the toggle still flips its icon, but nothing loads or plays. */
export function provideMockMusicService(): Provider {
  const enabled = new BehaviorSubject(true);
  return {
    provide: MusicService,
    useValue: {
      isMusicEnabled$: enabled.asObservable(),
      get isMusicCurrentlyEnabled() { return enabled.value; },
      toggleMusic: () => enabled.next(!enabled.value),
      playMusicTrack: log('MusicService', 'playMusicTrack'),
      stopMusic: () => {},
      setVolume: () => {},
    },
  };
}

/** Timer completions would advance the real game; here they only log. */
export function provideMockTimerService(): Provider {
  const respond = (name: string) => (...args: unknown[]) => { log('TimerService', name)(...args); return of({}); };
  return {
    provide: TimerService,
    useValue: {
      nextGamePhase: respond('nextGamePhase'),
      onTimerComplete: respond('onTimerComplete'),
      setWriteTimerDone: respond('setWriteTimerDone'),
      setContributionPhaseActive: respond('setContributionPhaseActive'),
    },
  };
}

/**
 * Registered for every story in .storybook/preview.ts. Components that call HttpClient directly
 * (finale, adventure, write-prompt, location) get an empty response instead of a network call.
 */
export function provideMockHttpClient(): Provider {
  const respond = (method: string) => (...args: unknown[]) => { log('HttpClient', method)(...args); return of(null); };
  return {
    provide: HttpClient,
    useValue: { get: respond('get'), post: respond('post'), put: respond('put'), delete: respond('delete') },
  };
}
