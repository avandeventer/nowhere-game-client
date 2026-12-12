import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { PlayerProgressComponent } from 'src/player-progress/player-progress.component';
import { GAME_CODE, mira, osric, players, tamsin, wren } from './fixtures';
import { provideMockGameService } from './mocks';

// The component expects its flags as a Map, which Storybook can't pass through args. Stories pick
// the flagged players by id instead, and render() builds the Map. The same component shows players
// done with the game state ("completed") and players ready to write ("are ready").
interface ProgressArgs {
  gameCode: string;
  doneIds: string[];
  statusLabel: string;
}

const meta: Meta<ProgressArgs> = {
  title: 'TV/Player Progress',
  component: PlayerProgressComponent,
  decorators: [applicationConfig({ providers: [provideMockGameService({ players })] })],
  args: { gameCode: GAME_CODE, doneIds: [], statusLabel: 'completed' },
  argTypes: {
    doneIds: {
      name: 'Players flagged',
      control: 'inline-check',
      options: players.map((p) => p.authorId),
      labels: Object.fromEntries(players.map((p) => [p.authorId, p.userName])),
    },
    statusLabel: { control: 'radio', options: ['completed', 'are ready'] },
  },
  render: ({ gameCode, doneIds, statusLabel }) => {
    const playerFlags = new Map(players.map((p) => [p.authorId, doneIds.includes(p.authorId)]));
    return { props: { gameCode, playerFlags, statusLabel } };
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

/** Before the write timer: players pressing Ready on their phones (ActivePlayerSession.isPlayerReadyToWrite). */
export const SomePlayersReadyToWrite: Story = {
  args: { doneIds: [mira.authorId, wren.authorId], statusLabel: 'are ready' },
};
