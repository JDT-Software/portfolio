import { COMPONENTS, type ComponentId } from "./pipeline";
import { LANES } from "./sorter";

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

const csharp = [
  ...box(21, 21, 3, [-11, -10, 0], (x, y) => {
    const r = Math.hypot(x - 10, y - 10);
    return r <= 10.4 && r >= 6.4 && !(x > 13 && Math.abs(y - 10) < 5) ? WHITE : null;
  }),
  ...box(21, 19, 3, [11, -9, 0], (x, y) => {
    const slant = x - 10 - Math.round((y - 9) * 0.15); // whole steps keep the ends square
    const upright = Math.abs(Math.abs(slant) - 4) <= 1;
    const across = Math.abs(Math.abs(y - 9) - 4) <= 1 && Math.abs(slant) <= 8;
    return upright || across ? ORANGE : null;
  }),
];

/** A packhouse line: one belt in, a sizing gate, and a lane and a bin for each size. The fruit is drawn by the scene. */
const belt = (w: number, d: number, x: number, z: number) => box(w, 1, d, [x, 0, z], (a, _, b) => ((w > d ? a : b) % 4 === 0 ? GREY : BLUE));
const sorter = [
  ...belt(19, 5, -8, 0),
  ...belt(5, 21, 4, 0),
  ...box(3, 8, 9, [-3, 1, 0], (_, y, z) => (y > 5 ? (y === 6 ? ORANGE : WHITE) : z === 0 || z === 8 ? WHITE : null)),
  ...LANES.flatMap(({ z }) => [
    ...belt(5, 5, 9, z),
    ...box(7, 5, 7, [15, -5, z], (x, y, d) => (y === 0 ? GREY : x === 0 || x === 6 || d === 0 || d === 6 ? WHITE : null)),
  ]),
  ...[-15, -9].flatMap((x) => [-2, 2].flatMap((z) => box(1, 5, 1, [x, -5, z], GREY))),
];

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

/** Where each building stands. Labels and moving orders use these too. */
export const SYSTEM = {
  shop: [-12, 0, 5],
  api: [0, 0, 0],
  database: [12, 0, 5],
  email: [-11, 0, -9],
} as const;

const pad = ([x, , z]: readonly [number, number, number]) => box(9, 1, 9, [x, -1, z], (a, _, b) => (a === 0 || a === 8 || b === 0 || b === 8 ? GREY : BLUE));
const system = [
  ...Object.values(SYSTEM).flatMap(pad),
  ...box(7, 5, 5, [...SYSTEM.shop], (x, y) => (y === 4 ? (x % 2 ? WHITE : ORANGE) : WHITE)),
  ...box(7, 10, 7, [...SYSTEM.api], (x, y, z) => (x > 0 && x < 6 && z > 0 && z < 6 && y < 9 ? null : y % 3 === 1 ? BLUE : WHITE)),
  ...box(7, 8, 7, [...SYSTEM.database], (x, y, z) => (Math.hypot(x - 3, z - 3) > 3.4 ? null : y % 3 === 2 ? BLUE : GREY)),
  ...box(7, 4, 5, [...SYSTEM.email], WHITE),
];

/** A gate that events pass over, striped so each kind of work looks different. */
const gate = (at: [number, number, number], stripe: (x: number, z: number) => boolean) =>
  box(5, 5, 5, at, (x, y, z) => (y === 4 ? (stripe(x, z) ? BLUE : WHITE) : x === 0 || x === 4 ? GREY : null));
const ground = (id: ComponentId): [number, number, number] => [COMPONENTS[id].place[0], 0, COMPONENTS[id].place[1]];

const pipeline = [
  ...(Object.keys(COMPONENTS) as ComponentId[]).flatMap((id) => {
    const [x, , z] = ground(id);
    return box(7, 1, 7, [x, -1, z], (a, _, b) => (a === 0 || a === 6 || b === 0 || b === 6 ? GREY : BLUE));
  }),
  ...box(5, 4, 5, ground("source"), (x, y) => (y === 3 && x % 2 === 0 ? ORANGE : WHITE)),
  ...box(5, 3, 5, ground("queue"), (_, y, z) => (y === 0 || z === 0 ? WHITE : null)),
  ...gate(ground("receipt"), (x, z) => x === 2 && z === 2),
  ...gate(ground("capture"), (x, z) => x > 0 && x < 4 && z > 0 && z < 4),
  ...gate(ground("transform"), (x) => x % 2 === 1),
  ...gate(ground("dispatch"), (_, z) => z % 2 === 1),
  ...box(5, 6, 5, ground("database"), (x, y, z) => (Math.hypot(x - 2, z - 2) > 2.5 ? null : y % 3 === 1 ? BLUE : GREY)),
  ...box(5, 4, 3, ground("planning"), (x, y, z) => (z < 2 ? WHITE : x > 0 && x < 4 && y > 0 && y < 3 ? BLUE : WHITE)),
  // Belts between neighbours.
  ...[[-10, -7], [0, -7], [10, -7], [0, 7]].flatMap(([x, z]) => box(3, 1, 3, [x, -1, z], WHITE)),
  ...[5, 15].flatMap((x) => box(3, 1, 7, [x, -1, 0], WHITE)),
];

const random = seeded(42);
const landscape = box(50, 1, 30, [0, 0, 0], () => {
  const r = random();
  return r > 0.97 ? ORANGE : r > 0.86 ? WHITE : r > 0.7 ? GREY : BLUE;
});

const envelope = [
  ...box(32, 20, 2, [0, -10, -1], WHITE),
  ...box(32, 20, 1, [0, -10, 1], (x, y) => (Math.abs(y - (6 + Math.abs(x - 15.5) * 0.85)) < 1 ? ORANGE : null)),
];

const land = formation("landscape", landscape); // used more than once

/** One per section of the page, in order. */
export const FORMATIONS: Formation[] = [
  formation("csharp", csharp),
  formation("sorter", sorter),
  land,
  formation("pipeline", pipeline),
  land,
  formation("book", book),
  formation("system", system),
  land,
  formation("envelope", envelope),
];
