import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { ActiveGameStateSession } from 'src/assets/active-game-state-session';
import { PlayerProgressComponent } from 'src/player-progress/player-progress.component';
import { GAME_CODE, mira, osric, players, tamsin, wren } from './fixtures';
import { provideMockGameService } from './mocks';

// The component expects ActiveGameStateSession.isPlayerDone as a Map, which Storybook can't pass
// through args. Stories pick the finished players by id instead, and render() builds the Map.
interface ProgressArgs {
  gameCode: string;
  doneIds: string[];
}

const meta: Meta<ProgressArgs> = {
  title: 'TV/Player Progress',
  component: PlayerProgressComponent,
  decorators: [applicationConfig({ providers: [provideMockGameService({ players })] })],
  args: { gameCode: GAME_CODE, doneIds: [] },
  argTypes: {
    doneIds: {
      name: 'Players done',
      control: 'inline-check',
      options: players.map((p) => p.authorId),
      labels: Object.fromEntries(players.map((p) => [p.authorId, p.userName])),
    },
  },
  render: ({ gameCode, doneIds }) => {
    const activeGameStateSession = new ActiveGameStateSession();
    activeGameStateSession.isPlayerDone = new Map(players.map((p) => [p.authorId, doneIds.includes(p.authorId)]));
    return { props: { gameCode, activeGameStateSession } };
  },
};
export default meta;
type Story = StoryObj<ProgressArgs>;

/** Nobody has finished yet: the component hides itself. */
export const NobodyDone: Story = {};

export const OnePlayerDone: Story = {
  args: { doneIds: [osric.authorId] },
};

export const MostPlayersDone: Story = {
  args: { doneIds: [mira.authorId, osric.authorId, tamsin.authorId] },
};

export const EveryoneDone: Story = {
  args: { doneIds: [mira.authorId, osric.authorId, wren.authorId, tamsin.authorId] },
};
