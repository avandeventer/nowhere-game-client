/**
 * Player identity colors, assigned by player index. The actual values live in
 * nowhere-colors.scss (--nw-player-1 .. --nw-player-8) so they can be changed in one place.
 */
export const PLAYER_COLORS: readonly string[] = Array.from(
  { length: 8 },
  (_, i) => `var(--nw-player-${i + 1})`
);

export function getPlayerColor(index: number): string {
  return PLAYER_COLORS[index % PLAYER_COLORS.length];
}
