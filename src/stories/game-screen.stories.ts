import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { GameState } from 'src/assets/game-state';
import { GameStateManagerComponent } from 'src/game-state-manager/game-state-manager.component';
import {
  activePlayerSession,
  endingSession,
  epilogueWinner,
  GAME_CODE,
  mira,
  osric,
  outcomeDisplay,
  phases,
  playersDone,
  tamsin,
} from './fixtures';
import { GameServiceData, provideMockGameService, provideMockMusicService, provideMockTimerService } from './mocks';

// The whole TV screen for each state in the Dungeon Mode flow (GameState.getNextGameStateDungeonMode
// with the locationVoting flag on), in play order. GameStateManagerComponent reads the game state
// from a Firestore listener rather than an input, so each story feeds that listener (and the phase
// info, winners and players endpoints) through the mock GameService.

const screen = (data: GameServiceData) => [
  applicationConfig({ providers: [provideMockGameService(data), provideMockMusicService(), provideMockTimerService()] }),
];

/** Writing phases: every player pressed Ready (so startTimer is on), and some players are already done. */
const writing = (overrides: Partial<GameServiceData> = {}): GameServiceData => ({
  activePlayerSession: activePlayerSession({ startTimer: true }),
  isPlayerDone: playersDone(mira, osric),
  ...overrides,
});

/** SHARE_TEXT writing after the outer timer ran out: players are adding to each other's text. */
const contributing = (overrides: Partial<GameServiceData> = {}): GameServiceData =>
  writing({ activePlayerSession: activePlayerSession({ startTimer: true, contributionPhaseActive: true }), ...overrides });

const meta: Meta<GameStateManagerComponent> = {
  title: 'TV/Game Screen',
  component: GameStateManagerComponent,
  args: { gameCode: GAME_CODE },
  argTypes: { gameSessionCreated: { action: 'gameSessionCreated' } },
};
export default meta;
type Story = StoryObj<GameStateManagerComponent>;

// ---------- Lobby & intro ----------

/** INIT: welcome card and join QR code. */
export const Lobby: Story = {
  decorators: screen({ gameState: GameState.INIT }),
};

/** PREAMBLE: the map description, read aloud by the second player to join. */
export const Preamble: Story = {
  decorators: screen({ gameState: GameState.PREAMBLE, phaseInfo: phases.preamble }),
};

// ---------- Choosing a path ----------

export const LocationVoting: Story = {
  decorators: screen({ gameState: GameState.LOCATION_VOTING, phaseInfo: phases.locationVoting, isPlayerDone: playersDone(osric) }),
};

// ---------- Playing encounters (loops per player) ----------

/** NAVIGATE_WINNER: the location board with who is there. */
export const NavigateWinner: Story = {
  decorators: screen({ gameState: GameState.NAVIGATE_WINNER, phaseInfo: phases.navigateWinner }),
};

export const MakePartnerChoiceVoting: Story = {
  decorators: screen({ gameState: GameState.MAKE_PARTNER_CHOICE_VOTING, phaseInfo: phases.makePartnerChoiceVoting }),
};

export const AcceptPartnerChoiceVoting: Story = {
  decorators: screen({ gameState: GameState.ACCEPT_PARTNER_CHOICE_VOTING, phaseInfo: phases.acceptPartnerChoiceVoting }),
};

export const AcceptPartnerChoiceWinner: Story = {
  decorators: screen({ gameState: GameState.ACCEPT_PARTNER_CHOICE_WINNER, phaseInfo: phases.acceptPartnerChoiceWinner }),
};

/** MAKE_CHOICE_VOTING: the only state that hides the player-progress bubbles. */
export const MakeChoiceVoting: Story = {
  decorators: screen({ gameState: GameState.MAKE_CHOICE_VOTING, phaseInfo: phases.makeChoiceVoting }),
};

export const MakeChoiceWinner: Story = {
  decorators: screen({
    gameState: GameState.MAKE_CHOICE_WINNER,
    phaseInfo: phases.makeChoiceWinner,
    activePlayerSession: activePlayerSession({ outcomeDisplay }),
  }),
};

export const MakeOutcomeChoiceVoting: Story = {
  decorators: screen({ gameState: GameState.MAKE_OUTCOME_CHOICE_VOTING, phaseInfo: phases.makeOutcomeChoiceVoting }),
};

export const MakeOutcomeChoiceWinner: Story = {
  decorators: screen({
    gameState: GameState.MAKE_OUTCOME_CHOICE_WINNER,
    phaseInfo: phases.makeOutcomeChoiceWinner,
    activePlayerSession: activePlayerSession({ outcomeDisplay }),
  }),
};

// ---------- Ending ----------

/** ENDING_PREAMBLE: the goal description, read aloud by the middle player (offset by round). */
export const EndingPreamble: Story = {
  decorators: screen({ gameState: GameState.ENDING_PREAMBLE, phaseInfo: phases.endingPreamble, roundNumber: 4 }),
};

/** DEFINING_TRAITS_VOTING: one central story; each player picks a trait as Defining or Price on their phone. */
export const DefiningTraits: Story = {
  decorators: screen({ gameState: GameState.DEFINING_TRAITS_VOTING, phaseInfo: phases.definingTraits, roundNumber: 4 }),
};

export const WriteEpilogues: Story = {
  decorators: screen(writing({ gameState: GameState.WRITE_EPILOGUES, phaseInfo: phases.writeEpilogues, roundNumber: 4 })),
};

/** WRITE_EPILOGUES before the timer: two players have pressed Ready, so the bubbles read "2 of 4 players are ready". */
export const WriteEpiloguesWaitingForReady: Story = {
  decorators: screen({
    gameState: GameState.WRITE_EPILOGUES,
    phaseInfo: phases.writeEpilogues,
    roundNumber: 4,
    activePlayerSession: activePlayerSession({ startTimer: false, isPlayerReadyToWrite: playersDone(mira, osric) }),
  }),
};

/** WRITE_EPILOGUES with the 90s epilogue contribution ring running. */
export const WriteEpiloguesContributing: Story = {
  decorators: screen(contributing({ gameState: GameState.WRITE_EPILOGUES, phaseInfo: phases.writeEpilogues, roundNumber: 4 })),
};

export const WriteEpiloguesWinner: Story = {
  decorators: screen({ gameState: GameState.WRITE_EPILOGUES_WINNER, phaseInfo: phases.writeEpiloguesWinner, winningSubmissions: epilogueWinner, roundNumber: 4 }),
};

/** ENDING: one player's traits summary and epilogue, stepped through one player at a time. */
export const Ending: Story = {
  decorators: screen({
    gameState: GameState.ENDING,
    phaseInfo: phases.ending,
    activePlayerSession: endingSession,
    isPlayerDone: playersDone(tamsin),
    roundNumber: 4,
  }),
};

/** FINALE: save the stories or start a new game. */
export const Finale: Story = {
  decorators: screen({ gameState: GameState.FINALE, roundNumber: 4 }),
};
