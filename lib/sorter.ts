/**
 * The packhouse line, as plain numbers in grid cells: fruit comes in on one
 * belt, passes under the sizing gate and leaves on the lane for its size.
 */
export const LANES = [
  { z: -8, size: 1.8 },
  { z: 0, size: 2.5 },
  { z: 8, size: 3.2 },
] as const;

const BELT = 0.5; // the top of the belt
const [START, SPLIT, EDGE, BIN] = [-17, 4, 12, 15];

/** Where a fruit is when it is s of the way (0 to 1) down its lane. */
export function fruitAt(s: number, lane: number) {
  const { z, size } = LANES[lane];
  const rest = BELT + size / 2;
  const route = [[START, rest, 0], [SPLIT, rest, 0], [SPLIT, rest, z], [EDGE, rest, z], [BIN, rest - 4, z]];
  const lengths = route.slice(1).map((to, i) => Math.hypot(...to.map((v, axis) => v - route[i][axis])));
  let left = s * lengths.reduce((sum, length) => sum + length, 0);
  let leg = 0;
  while (leg < lengths.length - 1 && left > lengths[leg]) left -= lengths[leg++];
  const t = lengths[leg] ? Math.min(1, left / lengths[leg]) : 1;
  const [x, y, across] = route[leg].map((v, axis) => v + (route[leg + 1][axis] - v) * t);
  return { x, y, z: across };
}
