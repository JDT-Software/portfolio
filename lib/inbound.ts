import { BELT, COMPONENTS, EVENT_SIZE, type Step } from "./pipeline";

/**
 * The inverse flow, inbound purchase order integration: the SCP system suggests
 * what to buy, and the middleware creates draft purchase orders in the ERP. The
 * route and wording are Jacques's own. The two end buildings swap places first,
 * so this flow also runs from left to right.
 */
export const INBOUND_STEPS: Step[] = [
  { at: "scp", text: "The planning system sends a webhook with a list of suggested purchase lines." },
  { at: "queue", text: "The queue buffers the webhook until the middleware is ready." },
  { at: "log", text: "The whole list is stored as one Pending transaction event before any processing starts." },
  { at: "capture", text: "This stage is skipped, because the webhook already contains the lines needed." },
  { at: "transform", text: "The lines are validated, then grouped into one order per supplier." },
  { at: "database", text: "PostgreSQL supplies the supplier match, plus the price and tax details from each product's latest purchase order." },
  { at: "dispatch", text: "For each supplier, one API call creates the purchase and a second adds its order lines." },
  { at: "erp", text: "The purchase order arrives as a draft." },
];

/** The supplier of each line, in the order the lines arrive. */
export const LINES = [0, 1, 2, 1, 2, 0];
export const SUPPLIERS = ["#ffffff", "#7fa4e8", "#3559a8"];
/** A line's place when they are grouped: a column for each supplier. */
export const column = (i: number) => ({ across: LINES[i] - 1, row: LINES.slice(0, i).filter((other) => other === LINES[i]).length });

/** What the scene shows right now. lib/playInbound.ts moves these with GSAP. y is the underside. */
export const list = { x: 0, y: BELT, z: 0, size: 0, faded: 0, squash: 0 };
/** loose: 0 on top of the list, 1 at its own x, y and z. grouped: 0 as they arrived, 1 by supplier. */
export const lines = LINES.map(() => ({ x: 0, y: 0, z: 0, size: 0, loose: 0, big: 0, tag: 0 }));
export const grouping = { grouped: 0 };
export const folders = SUPPLIERS.map(() => ({ x: 0, y: 0, z: 0, size: 0, stamp: 0 }));
export const lookup = { reach: 0, fetched: 0 };
export const inboundRipples = Array.from({ length: 3 }, () => ({ x: 0, z: 0, force: 1, t: 1 }));

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where a line sits on top of the list. */
export function seat(i: number) {
  const { across, row } = column(i);
  return {
    x: list.x + mix((i % 3) - 1, across, grouping.grouped) * 0.62 * list.size,
    y: list.y + list.size * EVENT_SIZE * (1 - list.squash),
    z: list.z + (mix(Math.floor(i / 3), row, grouping.grouped) - 0.5) * 0.8 * list.size,
  };
}

export interface Box { x: number; y: number; z: number; w: number; h: number; d: number; color: string; faded: number }

/** The lines, their price tags, the folders and their Draft stamps, as boxes to draw. */
export function inboundBoxes(): Box[] {
  const boxes: Box[] = [];
  lines.forEach(({ x, y, z, size, loose, big, tag }, i) => {
    if (size <= 0) return;
    const on = seat(i);
    const at = { x: mix(on.x, x, loose), y: mix(on.y, y, loose), z: mix(on.z, z, loose) };
    const wide = mix(0.5, 1.5, big) * size;
    const high = mix(0.3, 0.9, big) * size;
    boxes.push({ ...at, w: wide, h: high, d: wide, color: SUPPLIERS[LINES[i]], faded: list.faded * (1 - loose) });
    if (tag > 0) boxes.push({ ...at, y: at.y + high, w: wide * 0.45 * tag, h: wide * 0.3 * tag, d: wide * 0.45 * tag, color: "#fca311", faded: 0 });
  });
  folders.forEach(({ x, y, z, size, stamp }, s) => {
    if (size <= 0) return;
    boxes.push({ x, y, z, w: 1.5 * size, h: 0.4 * size, d: 3 * size, color: SUPPLIERS[s], faded: 0 });
    if (stamp > 0) boxes.push({ x, y: y + 0.4 + (1 - stamp) * 3, z: z + 1, w: 1.2 * stamp * size, h: 0.3 * size, d: 0.7 * stamp * size, color: "#fca311", faded: 0 });
  });
  return boxes;
}
export const MOST_BOXES = LINES.length * 2 + SUPPLIERS.length * 2;

export const [START, END] = [-COMPONENTS.scp.place[0], -COMPONENTS.erp.place[0]]; // where the two ends stand once they have swapped
