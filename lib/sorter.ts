/**
 * The packhouse line, as plain numbers in grid cells and seconds. Oranges drop
 * from a hopper and roll under a scanner. Good ones become boxes of data and go to
 * the truck for their size; faulty ones are kicked into a crate.
 */
export const LANES = [
  { z: -8, size: 1.7 },
  { z: 0, size: 2.25 },
  { z: 8, size: 2.8 },
] as const;
export const HOPPER = { x: -16, y: 11 };
export const SCANNER = -3;
export const CRATE = { x: -5, z: 13 };
export const TRUCK_X = 13; // the middle of a parked truck's bed
const [SPLIT, EDGE] = [4, 9.4];
const [BELT, FLOOR, BED] = [0.5, -4.5, -2.5]; // the tops of the belt, the crate's floor and a truck's bed

export const SPEED = 6; // cells a second along the belt
export const SPACING = 0.75; // seconds between one fruit and the next
const [FALL, BOUNCE, TOSS] = [0.6, 0.5, 0.6]; // seconds

/**
 * What comes down the line, over and over. A number is a lane; x is faulty. Each
 * lane has five places in a row without a box, which is when its trucks swap.
 */
const ROUND = "020x1021x012x1";
const TRIP = ROUND.length * SPACING; // seconds from one truck to the next
const DRIVE = 1.5; // seconds to drive off, and again for the next to back in
const AWAY = 30; // cells

/** The last box of each lane's load: the one with the longest wait after it. */
const waits = (kind: string, i: number) => [...(ROUND + ROUND)].findIndex((other, k) => k > i && other === kind) - i;
const LAST = LANES.map((_, lane) => {
  const own = [...ROUND].flatMap((kind, i) => (kind === String(lane) ? [i] : []));
  return own.reduce((best, i) => (waits(String(lane), i) > waits(String(lane), best) ? i : best));
});
const landsAfter = (lane: number) => FALL + (SPLIT - HOPPER.x + Math.abs(LANES[lane].z) + EDGE - SPLIT) / SPEED + TOSS;

// Two rounds, so a box has left on its truck well before the same fruit drops again.
export const FRUIT = [...(ROUND + ROUND)].map((kind, i) => {
  const fault = kind === "x";
  const lane = fault ? 1 : Number(kind);
  const lands = landsAfter(lane);
  const later = (LAST[lane] - i + 2 * ROUND.length) % ROUND.length; // places until the load is complete
  return {
    fault,
    lane,
    size: LANES[lane].size,
    lands, // seconds after the hopper
    leaves: lands + later * SPACING + 0.4,
    // Which corner it lands in: counted back from the end of its load, or round the crate in turn.
    slot: fault
      ? [...ROUND.slice(0, i % ROUND.length)].filter((other) => other === kind).length
      : [...(ROUND + ROUND + ROUND).slice(i + 1, i + 1 + later)].filter((other) => other === kind).length,
  };
});
export const LIFE = FRUIT.length * SPACING; // seconds until everything repeats

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** How far a truck has gone, this many seconds after it set off. */
const driven = (t: number) => AWAY * clamp(t / DRIVE) ** 2;

/** Where a lane's truck is: x ahead of its parking place, and y as it bounces under each box. */
export function truckAt(lane: number, time: number) {
  const since = (((time - LAST[lane] * SPACING - landsAfter(lane) - 0.4) % TRIP) + TRIP) % TRIP;
  const x = since < DRIVE ? driven(since) : AWAY * (1 - clamp((since - DRIVE) / DRIVE)) ** 2;
  const y = [...ROUND].reduce((sum, kind, i) => {
    if (kind !== String(lane)) return sum;
    const landed = (((time - i * SPACING - landsAfter(lane)) % TRIP) + TRIP) % TRIP;
    return sum - 0.7 * Math.exp(-6 * landed) * Math.sin(Math.min(landed * 14, 40));
  }, 0);
  return { x, y, leaving: since < DRIVE ? since / DRIVE : 0 };
}

/** One fruit, this many seconds after it left the hopper. */
export function journey(index: number, age: number) {
  const { fault, lane, size, slot, leaves } = FRUIT[index];
  const rest = BELT + size / 2;
  const corner = (5 - size) / 2; // the crate and the trucks are 5 wide inside
  const dx = slot % 2 ? corner : -corner;
  const dz = slot === 1 || slot === 2 ? corner : -corner;
  const show = Math.min(clamp(age * 6), clamp(((fault ? 15 : leaves + DRIVE) - age) * 3));
  const at = (x: number, y: number, z: number, more: { roll?: number; digital?: number; sinceScan?: number } = {}) =>
    ({ x, y, z, show, roll: 0, digital: 0, sinceScan: -1, ...more });

  // Out of the hopper, with one bounce.
  if (age < FALL) return at(HOPPER.x, mix(HOPPER.y, rest, (age / FALL) ** 2), 0);
  const rolled = (age - FALL) * SPEED;
  const hop = clamp((age - FALL) / BOUNCE);
  const x = HOPPER.x + rolled;
  const roll = rolled / (size / 2);
  const sinceScan = (x - SCANNER) / SPEED; // seconds; negative before the scanner

  if (fault) {
    const KICK = SCANNER + 3;
    if (x < KICK) return at(x, rest + 10 * hop * (1 - hop), 0, { roll, sinceScan });
    const t = clamp((x - KICK) / SPEED / 1.1);
    const y = mix(rest, FLOOR + size / 2, t) + 36 * t * (1 - t);
    return at(mix(KICK, CRATE.x + dx, t), y, mix(0, CRATE.z + dz, t), { roll: (KICK - HOPPER.x) / (size / 2) + t * 9, sinceScan });
  }

  const digital = clamp(sinceScan / 0.35);
  if (x < SPLIT) return at(x, rest + 10 * hop * (1 - hop), 0, { roll, digital, sinceScan });
  const { z } = LANES[lane];
  const across = x - SPLIT;
  if (across < Math.abs(z)) return at(SPLIT, rest, Math.sign(z) * across, { digital, sinceScan });
  const along = SPLIT + across - Math.abs(z);
  if (along < EDGE) return at(along, rest, z, { digital, sinceScan });
  const t = clamp((along - EDGE) / SPEED / TOSS);
  return at(
    mix(EDGE, TRUCK_X + dx, t) + driven(age - leaves),
    mix(rest, BED + size / 2, t) + 14 * t * (1 - t),
    mix(z, z + dz, t),
    { digital, sinceScan },
  );
}

/** The straight pieces of belt, each running from one point to another. */
export const BELTS = [
  { from: [-17, 0], to: [2, 0] },
  ...[-1, 1].map((side) => ({ from: [SPLIT, side], to: [SPLIT, side * 10] })),
  ...LANES.map(({ z }) => ({ from: [6.5, z], to: [9.5, z] })),
];
