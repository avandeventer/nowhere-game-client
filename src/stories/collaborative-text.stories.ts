import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { CollaborativeTextComponent } from 'src/collaborative-text/collaborative-text.component';
import { GameState } from 'src/assets/game-state';
import { GAME_CODE, phases } from './fixtures';
import { GameServiceData, provideMockGameService } from './mocks';

// The collaborative-text panel on its own, one story per writing mode. Every other Dungeon Mode state
// is covered as a whole TV screen (timer, progress bubbles, background) in "TV/Game Screen".

const withData = (data: GameServiceData) => [applicationConfig({ providers: [provideMockGameService(data)] })];

const meta: Meta<CollaborativeTextComponent> = {
  title: 'TV/Collaborative Text',
  component: CollaborativeTextComponent,
  args: {
    gameCode: GAME_CODE,
    gameState: GameState.WHAT_HAPPENS_HERE,
    phaseInfo: phases.whatHappensHere,
    gameBoard: null,
    outcomeDisplay: [],
  },
  argTypes: {
    gameState: { control: 'select', options: Object.values(GameState) },
    winningSubmissionLoaded: { action: 'winningSubmissionLoaded' },
  },
};
export default meta;
type Story = StoryObj<CollaborativeTextComponent>;

// ---------- Writing (SUBMISSION) ----------

/** SHARE_TEXT writing: question, instruction, and the "COLLABORATIVE MODE" panel. */
export const WritingShareText: Story = {
  decorators: withData({}),
};

/** RAPID_FIRE writing (SET_ENCOUNTERS, WHAT_CAN_WE_TRY): the "RAPID FIRE" panel. */
export const WritingRapidFire: Story = {
  args: { gameState: GameState.SET_ENCOUNTERS, phaseInfo: phases.setEncounters },
  decorators: withData({}),
};

/**
 * DEFINING_TRAITS_VOTING arrives with collaborativeMode CHOOSE, which this client has no label
 * for: the mode panel heading is empty while the backend still sends SHARE_TEXT instructions.
 */
export const WritingChooseMode: Story = {
  args: { gameState: GameState.DEFINING_TRAITS_VOTING, phaseInfo: phases.definingTraits },
  decorators: withData({}),
};
