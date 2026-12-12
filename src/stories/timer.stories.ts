import { Meta, StoryObj } from '@storybook/angular';
import { TimerComponent } from 'src/timer/timer.component';

// The timer is position: fixed in the top-left corner of the TV (topPx/leftPx).
const meta: Meta<TimerComponent> = {
  title: 'TV/Timer',
  component: TimerComponent,
  args: {
    duration: 90,
    topPx: 80,
    leftPx: 20,
    autoStart: false,
    manualStart: false,
    innerDuration: null,
    innerManualStart: false,
  },
  argTypes: {
    timerComplete: { action: 'timerComplete' },
    innerTimerComplete: { action: 'innerTimerComplete' },
    timerTick: { action: 'timerTick' },
  },
};
export default meta;
type Story = StoryObj<TimerComponent>;

/** Waiting for every player to press Ready on their phone (ActivePlayerSession.startTimer is false). */
export const WaitingToStart: Story = {};

/** Counting down: every player is ready, so the backend flipped startTimer to true. */
export const Running: Story = {
  args: { manualStart: true },
};

/** The last 10 seconds: countdown turns to the warning style. */
export const Warning: Story = {
  args: { manualStart: true, duration: 12 },
};

/**
 * SHARE_TEXT writing phases: an inner ring for the contribution phase. Before the contribution
 * phase starts, the inner ring is full and the outer timer counts down.
 */
export const ShareTextBeforeContribution: Story = {
  args: { manualStart: true, innerDuration: 60 },
};

/** Contribution phase active (contributionPhaseActive): the outer ring fades and the inner one counts down. */
export const ShareTextContributionPhase: Story = {
  args: { manualStart: true, innerDuration: 60, innerManualStart: true },
};
