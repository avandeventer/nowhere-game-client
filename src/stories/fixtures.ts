// Sample game data for the TV (game-client) Storybook stories. Shapes and instruction strings mirror
// what the backend sends for Dungeon Mode (see nowhere_java CollaborativeTextPhaseInfoHelper and
// GameState.getPhaseBaseInfo, plus nowhere_java/src/docs/.OUTCOMES.md). The story text is made up.
import { ActivePlayerSession } from 'src/assets/active-player-session';
import { TextSubmission } from 'src/assets/collaborative-text-phase';
import { CollaborativeMode, CollaborativeTextPhaseInfo, PhaseType } from 'src/assets/collaborative-text-phase-info';
import { GameSessionDisplay } from 'src/assets/game-session-display';
import { Location } from 'src/assets/location';
import { Option } from 'src/assets/option';
import { Player } from 'src/assets/player';
import { Story } from 'src/assets/story';
import { Trait } from 'src/assets/trait';

export const GAME_CODE = 'DEMO';

// Fixtures passed as story args must be plain objects, not class instances. Storybook's channel
// serializer (telejson) tags class instances in place with a `_constructor-name_` field; because
// these fixtures are shared module-level objects, the tag leaks into the next story's inferred
// argTypes and the Controls panel breaks after switching stories. structuredClone drops
// prototypes all the way down. (Same fix as nowhere-player-client/src/stories/fixtures.ts.)
const plain = <T>(value: T): T => structuredClone(value);

/**
 * The backend sends a mode this client's CollaborativeMode enum doesn't declare (INFORMATION for
 * preambles). Typed loosely so stories can reproduce exactly what the TV receives.
 */
const BackendMode = {
  ...CollaborativeMode,
  INFORMATION: 'INFORMATION' as CollaborativeMode,
};

// Backend strings from CollaborativeTextPhaseInfoHelper.getCollaborativeModeInstructions. Every
// SUBMISSION phase that isn't RAPID_FIRE gets the SHARE_TEXT text, including INFORMATION
// (preambles). VOTING and WINNING phases get an empty string.
const RAPID_FIRE_MODE_TEXT = 'Submit as many ideas as you can from your device!';
const SHARE_TEXT_MODE_TEXT =
  "Submit your text so that others can add to it! Don't worry about thinking too hard about what you say. Your friends will help!";

// ---------- Players (joined order: Mira, Osric, Wren, Tamsin) ----------

function makeTrait(traitId: string, traitLabel: string, name: string, color: string): Trait {
  return Object.assign(new Trait(), { traitId, traitLabel, traitType: { name, color } });
}

function makePlayer(authorId: string, userName: string, displayName: string, extra: Partial<Player> = {}): Player {
  return plain(Object.assign(new Player(), { authorId, userName, displayName }, extra));
}

export const mira = makePlayer('p1', 'mira', 'Mira the Wanderer', {
  playerClass: { name: 'Scribe', description: 'Records histories', repercussionTypes: ['TRAIT'] },
  traits: [
    makeTrait('t1', 'Keeper of the Lantern', 'Trait', '#0288d1'),
    makeTrait('t2', 'Tide-touched', 'Trait', '#0288d1'),
    makeTrait('t3', 'the Unpaid', 'Title', '#7b1fa2'),
    makeTrait('t4', 'The Ferryman', 'Companion', '#E60000'),
  ],
  definingTraits: [
    { traitName: 'Keeper of the Lantern', category: 'TRAIT', type: 'DEFINING', sourceStoryId: null },
    { traitName: 'Left the ferryman unpaid', category: 'ENCOUNTER', type: 'PRICE', sourceStoryId: 'story-ferry' },
  ],
});
export const osric = makePlayer('p2', 'osric', 'Osric, Herald of Ash', {
  playerClass: { name: 'Bard', description: 'Spreads stories', repercussionTypes: ['SPREAD'] },
});
export const wren = makePlayer('p3', 'wren', 'Wren of the Reeds', {
  playerClass: { name: 'Warden', description: 'Guards companions', repercussionTypes: ['COMPANION'] },
});
export const tamsin = makePlayer('p4', 'tamsin', 'Tamsin Ashborn', {
  playerClass: { name: 'Oracle', description: 'Sees sequels', repercussionTypes: ['SEQUEL'] },
});

export const players: Player[] = [mira, osric, wren, tamsin];

const brief = (p: Player) => ({ authorId: p.authorId, displayName: p.displayName });

/** Which players have finished this phase, in the plain-object form Firestore delivers. */
export function playersDone(...done: Player[]): Record<string, boolean> {
  return Object.fromEntries(players.map((p) => [p.authorId, done.includes(p)]));
}

// ---------- Display text (GET /display) ----------

export const gameSessionDisplay: GameSessionDisplay = plain(
  Object.assign(new GameSessionDisplay(), {
    adventureMapName: 'The Lost Lands',
    entity: 'the Hollow King',
    mapDescription:
      'The Lost Lands lie beneath a sky that never finishes setting. Roads fold back on themselves, ' +
      'and every traveler who enters carries a story they have not yet told.',
    goalDescription:
      'The Hollow King waits at the center of the marsh. Whatever we have become on the road, we will ' +
      'bring it to his door.',
    endingDescription:
      'The marsh is quiet now. The lanterns have gone out one by one, and the road home is finally straight.',
  }),
);

// ---------- Locations & stories ----------

// Only some icons in this bucket exist (Tavern, Heart, Skull, Mountain); others 404.
const ICONS = 'https://storage.googleapis.com/nowhere_images/location_icons';

function makeLocation(id: string, label: string, icon: string, description = ''): Location {
  return Object.assign(new Location(), { id, label, iconDirectory: `${ICONS}/${icon}`, description });
}

function makeOption(optionId: string, optionText: string, successText: string, attemptText = ''): Option {
  return Object.assign(new Option(), { optionId, optionText, successText, attemptText });
}

export const marsh = makeLocation('loc-marsh', 'The Whispering Marsh', 'Heart.png',
  'Reeds taller than a rider hum in a wind that never reaches the water.');

const ferryStoryBase = (): Story =>
  Object.assign(new Story(), {
    storyId: 'story-ferry',
    gameCode: GAME_CODE,
    playerId: mira.authorId,
    playerIds: [mira.authorId],
    location: marsh,
    encounterLabel: { encounterId: 'enc-ferry', encounterLabel: 'The ferryman who takes no coin', textSubmission: null as unknown as TextSubmission },
    prompt:
      'A ferryman waits at the shore, his pole carved from a single bone. He holds out a hand, ' +
      'palm up, and does not look at you.',
    options: [
      makeOption('opt-1', 'Give him the lantern', 'Mira hands over the lantern. The water parts, and the far shore is suddenly close.'),
      makeOption('opt-2', 'Refuse and take the boat', 'Mira shoves off alone. Halfway across, the boat begins to sink.'),
    ],
  });

/** The encounter being played: prompt and options written, nothing chosen yet. */
export const ferryStory: Story = plain(ferryStoryBase());

/** The same encounter after the player chose option 1. */
export const ferryStoryChosen: Story = plain(Object.assign(ferryStoryBase(), { selectedOptionId: 'opt-1' }));

/**
 * DEFINING_TRAITS_VOTING's synthetic central story (CollaborativeTextPhaseInfoHelper
 * .buildDefiningTraitsStory): the prompt comes from the ending description; it has no options.
 */
export const definingTraitsStory: Story = plain(Object.assign(new Story(), {
  storyId: 'DEFINING_TRAITS_VOTING',
  gameCode: GAME_CODE,
  playerIds: players.map((p) => p.authorId),
  location: Object.assign(new Location(), { id: 'DEFINING_TRAITS_VOTING', label: '' }),
  prompt: 'The hollow king stirs beneath the marsh. As our journey nears its end, look back on who you have become.',
}));

/** Partner phases: Osric has joined Mira's encounter. */
export const ferryStoryWithPartner: Story = plain(
  Object.assign(ferryStoryBase(), { playerIds: [mira.authorId, osric.authorId], partnerIds: [osric.authorId] }),
);

/** Lines the backend adds below the success text once an outcome resolves. */
export const outcomeDisplay: string[] = ['Mira gains the trait Tide-touched.', 'Osric gains the title the Unpaid.'];

// ---------- Submissions ----------

/**
 * A finished submission as the backend stores it: originalText is empty and the first text is the
 * first addition (CollaborativeTextHelper.createNewSubmission). The TV's typing animation reads
 * `additions`, so each part becomes one addition.
 */
function submission(id: string, authorId: string, ...parts: string[]): TextSubmission {
  return {
    submissionId: id,
    authorId,
    originalText: '',
    currentText: parts.join(' '),
    additions: parts.map((addedText, i) => ({ additionId: `${id}-a${i}`, authorId, addedText, submissionId: i ? id : null })),
    createdAt: '2026-11-21T00:00:00Z',
    lastModified: '2026-11-21T00:00:00Z',
    isFinalized: true,
    totalVotes: 0,
    averageRanking: 0,
  };
}

export const epilogueWinner: TextSubmission[] = [
  submission('ep1', osric.authorId,
    'Mira walked out of the marsh at dawn, the lantern dark at last.',
    'She never spoke of the ferryman again,',
    'but on quiet nights the reeds outside her window still hum.'),
];

/** Location voting: submissionId = Location.id, currentText the label, outcomeType the image. */
export const locationVotingSubmissions: CollaborativeTextPhaseInfo['locationVotingSubmissions'] = [
  { submissionId: 'loc-marsh', currentText: 'The Whispering Marsh', outcomeType: `${ICONS}/Heart.png` },
  { submissionId: 'loc-mountain', currentText: 'The Grey Mountain', outcomeType: `${ICONS}/Mountain.png` },
  { submissionId: 'loc-tavern', currentText: 'The Last Tavern', outcomeType: `${ICONS}/Tavern.png` },
];

// ---------- Phase info (GET /collaborativeText/phaseInfo) ----------

function phase(overrides: Partial<CollaborativeTextPhaseInfo> & Pick<CollaborativeTextPhaseInfo, 'phaseQuestion' | 'phaseType'>): CollaborativeTextPhaseInfo {
  return plain({
    phaseInstructions: '',
    collaborativeMode: CollaborativeMode.SHARE_TEXT,
    collaborativeModeInstructions: '',
    showGameBoard: false,
    ...overrides,
  });
}

const readAloud = (p: Player) => `Have ${p.displayName} read the text below out loud!\n \n`;
const atMarsh = { storyToIterateOn: ferryStory, activePlayers: [brief(mira)], playersAtLocation: [brief(mira), brief(osric)] };

export const phases = {
  preamble: phase({
    phaseQuestion: gameSessionDisplay.mapDescription,
    phaseInstructions: readAloud(osric) + 'We will begin with some predictable stories. Pay attention here because soon we will be the ones writing these stories and giving each other choices.',
    collaborativeMode: BackendMode.INFORMATION,
    collaborativeModeInstructions: SHARE_TEXT_MODE_TEXT,
    phaseType: PhaseType.SUBMISSION,
  }),
  // Reader is the middle player offset by round: (4 / 2 + 4) % 4 = index 2, Wren (story uses round 4).
  endingPreamble: phase({
    phaseQuestion: gameSessionDisplay.goalDescription,
    phaseInstructions: readAloud(wren) + "We must now make our final selection. We'll soon understand how our journey has changed all of us.",
    collaborativeMode: BackendMode.INFORMATION,
    collaborativeModeInstructions: SHARE_TEXT_MODE_TEXT,
    phaseType: PhaseType.SUBMISSION,
  }),
  locationVoting: phase({
    phaseQuestion: 'What path will you take?',
    phaseInstructions: 'Each of us must choose our own path. Choose which path you will take and maybe you will meet your friends along the way!',
    phaseType: PhaseType.VOTING,
    locationVotingSubmissions,
  }),
  setEncounters: phase({
    phaseQuestion: 'What could we encounter here?',
    phaseInstructions: "Read the name of the location you've been assigned and list some things that we might see on our adventures there",
    collaborativeMode: CollaborativeMode.RAPID_FIRE,
    collaborativeModeInstructions: RAPID_FIRE_MODE_TEXT,
    phaseType: PhaseType.SUBMISSION,
  }),
  whatHappensHere: phase({
    phaseQuestion: 'What happens here?',
    phaseInstructions: 'Read the encounter title and add any description of it that you feel applies!',
    collaborativeModeInstructions: SHARE_TEXT_MODE_TEXT,
    phaseType: PhaseType.SUBMISSION,
  }),
  navigateWinner: phase({
    phaseQuestion: 'Time to seek answers',
    phaseInstructions: `${mira.displayName} should read the description on screen out loud!`,
    phaseType: PhaseType.WINNING,
    showGameBoard: true,
    ...atMarsh,
  }),
  makePartnerChoiceVoting: phase({
    phaseQuestion: 'Who will journey with you?',
    phaseInstructions: 'There are other players here! Decide if you trust them enough to partner with them.',
    phaseType: PhaseType.VOTING,
    ...atMarsh,
  }),
  acceptPartnerChoiceVoting: phase({
    phaseQuestion: 'Will you accept this companion?',
    phaseInstructions: 'Someone is being asked if they want to partner up. Look to your device and decide whether you accept.',
    phaseType: PhaseType.VOTING,
    ...atMarsh,
    storyToIterateOn: ferryStoryWithPartner,
  }),
  acceptPartnerChoiceWinner: phase({
    phaseQuestion: 'Will you accept this companion?',
    phaseInstructions: 'Your partnership has been decided',
    phaseType: PhaseType.WINNING,
    ...atMarsh,
    storyToIterateOn: ferryStoryWithPartner,
    activePlayers: [brief(mira), brief(osric)],
  }),
  makeChoiceVoting: phase({
    phaseQuestion: 'What do we choose?',
    phaseInstructions: `Your time has come. ${mira.displayName} should read the text below out loud and then choose the action they wish to take from their device.`,
    phaseType: PhaseType.VOTING,
    ...atMarsh,
  }),
  makeChoiceWinner: phase({
    phaseQuestion: 'What do we choose?',
    phaseInstructions: `${mira.displayName} should read the description on screen out loud!`,
    phaseType: PhaseType.WINNING,
    ...atMarsh,
    storyToIterateOn: ferryStoryChosen,
  }),
  makeOutcomeChoiceVoting: phase({
    phaseQuestion: 'Oh? Many paths lay before you',
    phaseInstructions: 'Set fate in motion. Rank the descriptions on your device starting with your favorite first.',
    phaseType: PhaseType.VOTING,
    ...atMarsh,
    storyToIterateOn: ferryStoryChosen,
  }),
  makeOutcomeChoiceWinner: phase({
    phaseQuestion: 'Our path is set',
    phaseInstructions: `${mira.displayName} should read the description on screen out loud!`,
    phaseType: PhaseType.WINNING,
    ...atMarsh,
    storyToIterateOn: ferryStoryChosen,
  }),
  definingTraits: phase({
    phaseQuestion: 'What defines you?',
    phaseInstructions: 'Look to your device. Choose one of your traits and decide whether it defined your journey, or was the price you paid along the way.',
    phaseType: PhaseType.VOTING,
    storyToIterateOn: definingTraitsStory,
    activePlayers: players.map(brief),
  }),
  writeEpilogues: phase({
    phaseQuestion: 'How have we grown?',
    phaseInstructions: "You've been assigned a player's character. Review their defining choices and write how their story concluded — did they achieve what they set out to become?",
    collaborativeModeInstructions: SHARE_TEXT_MODE_TEXT,
    phaseType: PhaseType.SUBMISSION,
  }),
  // No storyToIterateOn here, so activePlayers is null and the WINNING fallback text is used.
  writeEpiloguesWinner: phase({
    phaseQuestion: 'How have we grown?',
    phaseInstructions: 'The player whose turn it is should read their story out loud!',
    phaseType: PhaseType.WINNING,
  }),
  // ENDING is the PhaseBaseInfo votingState, so determinePhaseType reports VOTING, and the VOTING
  // branch of getPhaseInstructionsForMode replaces the base instructions (including the "Have
  // Tamsin read..." prefix) with the generic ranking text. The TV's ENDING screen doesn't show it.
  ending: phase({
    phaseQuestion: gameSessionDisplay.endingDescription,
    phaseInstructions: 'Set fate in motion. Rank the descriptions on your device starting with your favorite first.',
    collaborativeMode: BackendMode.INFORMATION,
    phaseType: PhaseType.VOTING,
  }),
} satisfies Record<string, CollaborativeTextPhaseInfo>;

// ---------- Active player session (Firestore gameSessions/{code}.activePlayerSession) ----------

export function activePlayerSession(overrides: Partial<ActivePlayerSession> = {}): ActivePlayerSession {
  return plain(Object.assign(new ActivePlayerSession(), { gameCode: GAME_CODE }, overrides));
}

/** ENDING: whose epilogue is on screen, with the outcome text the adventure feed reads out. */
export const endingSession = activePlayerSession({
  playerId: mira.authorId,
  outcomeDisplay: epilogueWinner[0].additions.map((a) => a.addedText),
});
