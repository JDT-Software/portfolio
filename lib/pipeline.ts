/**
 * The event pipeline: a simplified, anonymous model of a real integration.
 * This is the normal flow, webhook-driven ingestion; lib/inbound.ts has the
 * inverse one. The route and terms come from
 * Jacques's trace of the real code, so check with them before changing either.
 * The data is made up. Name no client, vendor or region.
 */
export type ComponentId = "erp" | "queue" | "log" | "capture" | "transform" | "dispatch" | "scp" | "database";

export interface PipelineComponent {
  name: string;
  /** Centre of the component on the grid (x, z), and its height in cells. */
  place: [x: number, z: number];
  height: number;
}

const LINE = -4; // the main line runs along x at this z
export const COMPONENTS: Record<ComponentId, PipelineComponent> = {
  erp: { name: "ERP", place: [-24, LINE], height: 5 },
  queue: { name: "Message queue", place: [-16, LINE], height: 2 },
  log: { name: "Event log", place: [-8, LINE], height: 5 },
  capture: { name: "Data capture stage", place: [0, LINE], height: 6 },
  transform: { name: "Transform stage", place: [8, LINE], height: 7 },
  dispatch: { name: "Dispatch stage", place: [16, LINE], height: 5 },
  scp: { name: "SCP system", place: [24, LINE], height: 7 },
  database: { name: "Relational database", place: [4, 6], height: 3 },
};

export interface Step {
  at: ComponentId;
  text: string;
}

export const STEPS: Step[] = [
  { at: "erp", text: "A record changes, and the ERP sends a webhook." },
  { at: "queue", text: "The queue buffers the webhook until the middleware is ready." },
  { at: "log", text: "The transaction event is stored as Pending before any processing starts." },
  { at: "capture", text: "API callbacks to the ERP fetch the full record." },
  { at: "database", text: "The full record is saved in PostgreSQL." },
  { at: "transform", text: "This stage is skipped, because the record's only destination is the database." },
  { at: "dispatch", text: "This stage is skipped too, and the event is finished with the status DispatchSkipped." },
];

/**
 * What the scene shows right now. lib/playFlow.ts moves these with GSAP and
 * lib/scene.ts draws them. Positions are in grid cells; y is the underside.
 */
export const EVENT_SIZE = 1.9; // cells
export const BELT = -0.5; // the top of the belts
const cube = () => ({ x: 0, y: BELT, z: 0, size: 0, faded: 0, squash: 0 });
export const event = cube(); // the transaction event
export const record = cube(); // the copy that goes to the database
/** The API callback: how far the beam reaches back to the ERP, and how far the data has come along it. */
export const callback = { reach: 0, fetched: 0 };
/** Which flow is on show. swap runs from 0 to 1 as the ERP and the SCP system trade places for the inverse one. */
export const view = { inverse: false, swap: 0 };
/** Rings that run through the floor, and bits that fly off. t goes from 0 to 1; at 1 there is nothing to see. */
export const ripples = Array.from({ length: 3 }, () => ({ x: 0, z: 0, force: 1, t: 1 }));
export const sparks = Array.from({ length: 2 }, () => ({ x: 0, y: 0, z: 0, t: 1 }));
