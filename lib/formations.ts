import { CHOMPER } from "./chomper";
import { GATES, MAILBOX, STATIONS } from "./order";
import { COMPONENTS } from "./pipeline";
import { DESK, POSTBOX } from "./robot";
import { CRATE, HOPPER, LANES, SCANNER } from "./sorter";

/**
 * The shapes the blocks build, as plain data. Each shape is a list of grid
 * cells; the scene moves every block from its cell in one shape to its cell in
 * the next. No Three.js here, so it can be tested without a browser.
 */
export const BLOCKS = 1500;

const WHITE = [1, 1, 1];
const GREY = [0.78, 0.8, 0.84];
const BLUE = [0.16, 0.27, 0.5];
const ORANGE = [0.988, 0.4, 0.006]; // --orange, in the linear colour Three.js works in
const GLASS = [0.02, 0.04, 0.1];
type Cell = [x: number, y: number, z: number, color: number[]];

export interface Formation {
  name: string;
  cells: number;
  positions: Float32Array;
  colors: Float32Array;
}

/** Repeatable "random" numbers, so every visit builds the same way. */
export function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function formation(name: string, cells: Cell[]): Formation {
  // Shuffled, so neighbours in one shape scatter to different parts of the next.
  const random = seeded(name.length * 7919);
  const order = cells.map((cell) => ({ cell, key: random() })).sort((a, b) => a.key - b.key);
  const positions = new Float32Array(BLOCKS * 3);
  const colors = new Float32Array(BLOCKS * 3);
  for (let i = 0; i < BLOCKS; i++) {
    const [x, y, z, color] = order[i % order.length].cell; // spare blocks double up inside another
    positions.set([x, y, z], i * 3);
    colors.set(color, i * 3);
  }
  return { name, cells: cells.length, positions, colors };
}

/** Every whole cell in a w × h × d box centred on x and z, standing on y. */
function box(w: number, h: number, d: number, at: [number, number, number], color: number[] | ((x: number, y: number, z: number) => number[] | null)): Cell[] {
  const cells: Cell[] = [];
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) for (let z = 0; z < d; z++) {
    const c = typeof color === "function" ? color(x, y, z) : color;
    if (c) cells.push([at[0] + x - (w - 1) / 2, at[1] + y, at[2] + z - (d - 1) / 2, c]);
  }
  return cells;
}

/** The dot-eater: a thick disc, rounded at the edge. The scene opens its mouth. */
const disc = [[0, 9], [1, 8.6], [2, 7.2]].flatMap(([z, r]) => (z ? [z, -z] : [z]).flatMap((side) =>
  box(18, 18, 1, [CHOMPER.x, -8.5, side], (x, y) => (Math.hypot(x - 8.5, y - 8.5) <= r ? ORANGE : null))));

/** The packhouse line: a hopper, a belt, a scanner, and a lane for each size. The scene adds the fruit and the trucks. */
const belt = (w: number, d: number, x: number, z: number) => box(w, 1, d, [x, 0, z], (a, _, b) => ((w > d ? b === 0 || b === d - 1 : a === 0 || a === w - 1) ? GREY : BLUE));
const crate = box(7, 5, 7, [CRATE.x, -5, CRATE.z], (a, y, b) => (a === 0 || a === 6 || b === 0 || b === 6 ? (y === 4 ? ORANGE : WHITE) : y === 0 ? GREY : null));
const sorter = ([
  ...belt(19, 5, -8, 0),
  ...belt(5, 21, 4, 0),
  ...box(3, 8, 9, [SCANNER, 1, 0], (_, y, z) => (y > 5 ? (y === 6 ? ORANGE : WHITE) : z === 0 || z === 8 ? WHITE : null)),
  ...LANES.flatMap(({ z }) => belt(3, 5, 8, z)),
  ...crate,
  ...box(5, 4, 5, [HOPPER.x, HOPPER.y - 1, 0], (x, y, z) => (x === 0 || x === 4 || z === 0 || z === 4 ? (y === 3 ? ORANGE : WHITE) : null)),
  ...box(1, 9, 1, [HOPPER.x - 2, 1, -2], GREY),
  ...box(1, 9, 1, [HOPPER.x + 2, 1, -2], GREY),
  ...[-15, -9].flatMap((x) => [-2, 2].flatMap((z) => box(1, 5, 1, [x, -5, z], GREY))),
] as Cell[]).map(([x, y, z, color]): Cell => [-x, y, z, color]); // runs right to left, so the trucks leave past the edge of the screen

/** One truck, facing along x with the middle of its bed at 0. Each lane's cab has its own colour. */
export const TRUCKS = [WHITE, ORANGE, BLUE].map((paint) => [
  ...box(7, 1, 7, [0, -3, 0], GREY),
  ...box(7, 2, 7, [0, -2, 0], (x, _, z) => (x === 0 || x === 6 || z === 0 || z === 6 ? WHITE : null)),
  ...box(3, 5, 7, [5, -3, 0], (x, y, z) => {
    if (x === 1 && y > 0 && y < 4 && z > 0 && z < 6) return null; // inside
    if (y === 3 && ((x === 2 && z > 0 && z < 6) || x === 1)) return GLASS;
    if (y === 0) return x === 2 && (z === 1 || z === 5) ? WHITE : GREY; // headlights and bumper
    return paint;
  }),
]);

/** A 3 × 5 pixel alphabet, just big enough for the book's cover. */
const ABC = ["010 110 011", "101 101 100", "111 110 100", "101 101 100", "101 110 011"].map((row) => row.replaceAll(" ", "0"));

/**
 * An open workbook, facing the reader: orange boards with a page on each side.
 * The two pages together are 32 × 20 cells, the shape of the screenshot. The
 * left board is the front cover, so its picture is mirrored: it is seen from behind.
 */
const book = [
  ...box(35, 22, 1, [0, -11, -1], (x, y) => {
    const col = 16 - x; // cells from the spine, along the front cover
    if (col < 0) return ORANGE;
    const letter = ABC[14 - y]?.[col - 3];
    if (letter === "1") return BLUE;
    return col >= 1 && col <= 15 && y >= 8 && y <= 16 ? WHITE : ORANGE;
  }),
  ...box(33, 20, 1, [0, -10, 0], (x) => (x === 16 ? GREY : WHITE)),
];

/** The spine that the cover and pages turn on, in cells in front of the back board. */
export const HINGE = 1;

/** Turns a point on the front cover around the spine: 0 is open flat, π is closed. */
export function foldCover(x: number, z: number, angle: number): [x: number, z: number] {
  const depth = z - HINGE;
  return [x * Math.cos(angle) + depth * Math.sin(angle), HINGE - x * Math.sin(angle) + depth * Math.cos(angle)];
}

type Place = { place: [x: number, z: number] };
/** A floor plate for each station. */
const plates = (stations: Place[]) => stations.flatMap(({ place: [x, z] }) => box(7, 1, 7, [x, -1, z], (a, _, b) => (a % 6 === 0 || b % 6 === 0 ? GREY : BLUE)));
const above = ({ place: [x, z] }: Place, y: number): [number, number, number] => [x, y, z];
/** Corner posts, without the one nearest the camera, so an event can be seen inside. */
const posts = (station: Place, height: number) => box(5, height, 5, above(station, 0), (x, _, z) => (x % 4 === 0 && z % 4 === 0 && x + z < 8 ? GREY : null));
/** Where cells overlap, the last one wins. */
const merge = (cells: Cell[]) => [...new Map(cells.map((cell) => [cell.slice(0, 3).join(), cell])).values()];
const door = (y: number, z: number) => y < 3 && z > 0 && z < 4;

/** A shopfront with a striped awning, and a door onto the belt. */
const shopfront = (station: Place) => box(5, 5, 5, above(station, 0), (x, y, z) => {
  if (y === 3) return x % 2 ? WHITE : ORANGE;
  if (x === 4 && door(y, z)) return null;
  if (x > 0 && z > 0 && x < 4 && z < 4 && y < 4) return null;
  return z === 4 && x > 0 && x < 4 && y > 0 && y < 3 ? BLUE : WHITE;
});

/** Buying a download: five stations on one straight belt. The scene adds the arms of the barriers. */
const { shop, provider, api, database, customer } = STATIONS;
const system = merge([
  ...plates([shop, provider, database, customer]),
  ...box(13, 1, 7, above(api, -1), (x, _, z) => (x % 12 === 0 || z % 6 === 0 ? GREY : BLUE)),
  ...box(47, 1, 3, [0, -1, 0], WHITE),
  ...shopfront(shop),
  // Payment provider: a bank with columns and a stepped roof.
  ...box(5, 5, 5, above(provider, 0), (x, y, z) => {
    if (y === 4) return WHITE;
    if (z === 4 || x === 4) return (z === 4 ? x : z) % 2 === 0 && !(x === 4 && door(y, z)) ? WHITE : null;
    return x === 0 || z === 0 ? BLUE : null;
  }),
  ...box(3, 1, 5, above(provider, 5), ORANGE),
  ...box(1, 1, 5, above(provider, 6), ORANGE),
  // API: a post for each barrier.
  ...GATES.flatMap((x) => box(1, 4, 1, [x, 0, -2], GREY)),
  ...box(5, 4, 5, above(database, 0), (x, y, z) => (Math.hypot(x - 2, z - 2) > 2.5 ? null : y % 2 === 1 ? BLUE : GREY)),
  // Customer: a house with a mailbox in front.
  ...box(5, 4, 4, [customer.place[0], 0, -0.5 - 1], (x, y, z) => (x > 0 && x < 4 && z > 0 && z < 3 ? null : (z === 3 && x % 2 === 1 && y > 0 && y < 3) || (x === 4 && z === 1 && y > 0 && y < 3) ? BLUE : WHITE)),
  ...[5, 3, 1].flatMap((w, y) => box(w, 1, 4, [customer.place[0], 4 + y, -1.5], ORANGE)),
  ...box(1, 2, 1, [MAILBOX.x, 0, MAILBOX.z], (_, y) => (y ? ORANGE : GREY)),
]);

const { erp, queue, log, capture, transform, dispatch, scp } = COMPONENTS;
const [LINE_X, LINE_Z] = capture.place;

/** The event pipeline: seven stations on one straight belt, with the database in front. */
const pipeline = merge([
  // The belts come last, so they win where they cross a station's floor.
  ...plates(Object.values(COMPONENTS)),
  ...[capture, transform].flatMap(({ place: [x] }) => box(3, 1, 11, [x, -1, LINE_Z + 6], WHITE)),
  ...box(51, 1, 3, [LINE_X, -1, LINE_Z], WHITE),
  ...shopfront(erp),
  // Message queue: a conveyor with five slots.
  ...box(5, 1, 5, above(queue, 0), (_, __, z) => (z % 4 === 0 ? WHITE : null)),
  ...box(5, 1, 5, above(queue, 1), (x, _, z) => (z % 4 === 0 && x % 2 === 0 ? BLUE : null)),
  // Event log: an open book on a desk, behind the belt.
  ...box(5, 2, 2, [log.place[0], 0, LINE_Z - 2.5], GREY),
  ...box(5, 3, 1, [log.place[0], 2, LINE_Z - 3], (x, y) => (x === 2 ? ORANGE : y === 1 ? BLUE : WHITE)),
  // Data capture: a scanner arch.
  ...posts(capture, 5),
  ...box(5, 1, 5, above(capture, 5), (x, _, z) => (x % 4 === 0 || z % 4 === 0 ? WHITE : BLUE)),
  // Transform: a press.
  ...posts(transform, 5),
  ...box(3, 1, 3, above(transform, 4), GREY),
  ...box(5, 1, 5, above(transform, 5), WHITE),
  ...box(3, 1, 3, above(transform, 6), BLUE),
  // Dispatch: a loading bay with a striped roof.
  ...posts(dispatch, 4),
  ...box(5, 1, 5, above(dispatch, 4), (x) => (x % 2 ? BLUE : WHITE)),
  // SCP system: an office with rows of windows.
  ...box(5, 7, 5, above(scp, 0), (x, y, z) => {
    if (x === 0 && door(y, z)) return null;
    if (x > 0 && z > 0 && x < 4 && z < 4 && y < 6) return null;
    return y % 2 === 1 && (x % 2 === 1 || z % 2 === 1) ? BLUE : WHITE;
  }),
  ...box(5, 3, 5, above(COMPONENTS.database, 0), (x, y, z) => (Math.hypot(x - 2, z - 2) > 2.5 ? null : y % 2 === 1 ? BLUE : GREY)),
]);

const random = seeded(42);
const landscape = box(50, 1, 30, [0, 0, 0], () => {
  const r = random();
  return r > 0.97 ? ORANGE : r > 0.86 ? WHITE : r > 0.7 ? GREY : BLUE;
});

/** A mailbox and a sloping desk on a patch of ground. lib/robot.ts adds the arm that works between them. */
const { x: boxX, width: boxWide, bottom: boxLow, height: boxHigh, depth: boxDeep } = POSTBOX;
const robot = [
  ...box(35, 1, 15, [-1, -13, 0], (x, _, z) => {
    const out = Math.hypot((x - 17) / 17.5, (z - 7) / 7.5);
    return out > 1 ? null : out > 0.86 ? GREY : BLUE;
  }),
  ...box(3, 3, 3, [boxX, -12, 0], GREY),
  ...box(boxWide, boxHigh, boxDeep, [boxX, boxLow, 0], (x, y, z) => {
    const gone = (a: number, b: number) => a < 0 || a >= boxWide || b < 0 || b >= boxHigh || (b === boxHigh - 1 && (a === 0 || a === boxWide - 1)); // rounded at the top
    if (gone(x, y)) return null;
    if (y === boxHigh - 1 && z === (boxDeep - 1) / 2) return null; // the slot in the roof
    const rim = gone(x - 1, y) || gone(x + 1, y) || gone(x, y - 1) || gone(x, y + 1);
    if (z === boxDeep - 1) return rim ? WHITE : y > 1 && y < 4 && x > 2 && x < 6 ? BLUE : GREY;
    return rim || z === 0 ? WHITE : null;
  }),
  ...box(7, DESK.front + 4, 5, [DESK.x, -12, 0], (x, y, z) => {
    const steps = DESK.front + 4 - z;
    return y >= steps ? null : y === steps - 1 ? WHITE : x === 0 || x === 6 || z === 4 ? GREY : null;
  }),
];

const land = formation("landscape", landscape); // used more than once

/** One per section of the page, in order. */
export const FORMATIONS: Formation[] = [
  formation("chomper", disc),
  formation("sorter", sorter),
  land,
  formation("pipeline", pipeline),
  land,
  formation("book", book),
  formation("system", system),
  land,
  formation("robot", robot),
];
