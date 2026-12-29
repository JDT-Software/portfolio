/**
 * The sorting line: a simplified, anonymous model of a real integration.
 * Every route here follows the real one, so check with Jacques before changing
 * the order of steps. The data is made up, and no client or vendor is named.
 */
export type StationId = "source" | "queue" | "receipt" | "capture" | "planning" | "dispatch" | "transform" | "vault";

export interface Station {
  /** The everyday name, and the engineering term it stands for. */
  plain: string;
  term: string;
  /** Centre of the station on the grid (x, z), and how high a parcel rests above it. */
  place: [x: number, z: number];
  top: number;
}

export const STATIONS: Record<StationId, Station> = {
  source: { plain: "Shop system", term: "Source system", place: [-15, -7], top: 6 },
  queue: { plain: "Loading dock", term: "Message queue", place: [-5, -7], top: 2.2 },
  receipt: { plain: "Stamp desk", term: "Event receipt", place: [5, -7], top: 6.5 },
  capture: { plain: "Inspection", term: "Data capture", place: [15, -7], top: 6.5 },
  vault: { plain: "Vault", term: "Database", place: [15, 7], top: 7.5 },
  transform: { plain: "Repacking", term: "Transform", place: [5, 7], top: 6.5 },
  dispatch: { plain: "Loading bay", term: "Dispatch", place: [-5, 7], top: 6.5 },
  planning: { plain: "Planning tool", term: "Planning system", place: [-15, 7], top: 6 },
};

export interface Step {
  at: StationId;
  text: string;
  /** How many parcels are still there after this step. Everything, unless it says so. */
  keep?: number;
  failed?: boolean;
}

export interface Scenario {
  label: string;
  parcels: number;
  steps: Step[];
}

const SAVED = "The full order is saved. Nothing has to be sent on, so it skips Repacking and Loading bay.";

export const SCENARIOS = {
  order: {
    label: "Send an order",
    parcels: 1,
    steps: [
      { at: "source", text: "An order changes, and a short message says so." },
      { at: "queue", text: "The message waits in line until it can be handled." },
      { at: "receipt", text: "It is logged, and a job is created for it." },
      { at: "capture", text: "The job fetches the full order." },
      { at: "vault", text: SAVED },
    ],
  },
  repeat: {
    label: "Send it twice",
    parcels: 2,
    steps: [
      { at: "source", text: "Two messages arrive about the same order." },
      { at: "queue", text: "Both wait in line." },
      { at: "receipt", text: "Both are logged, each with its own job." },
      { at: "capture", text: "The first job fetches the latest order." },
      { at: "capture", text: "The second sees that fetch already covers it, and stops.", keep: 1 },
      { at: "vault", text: "The order is saved once." },
    ],
  },
  fail: {
    label: "Break a station",
    parcels: 1,
    steps: [
      { at: "source", text: "An order changes, and a short message says so." },
      { at: "queue", text: "The message waits in line." },
      { at: "receipt", text: "It is logged, and a job is created for it." },
      { at: "capture", text: "The fetch fails. The job is marked as failed and stays here.", failed: true },
      { at: "capture", text: "A timer retries it from this step, not from the start. Retries are limited, so a broken job can't loop forever." },
      { at: "vault", text: "This time it works, and the order is saved." },
    ],
  },
  rush: {
    label: "Send a rush",
    parcels: 6,
    steps: [
      { at: "source", text: "Many orders change at once." },
      { at: "queue", text: "The queue holds them all, so the stations are never flooded." },
      { at: "receipt", text: "Each one is logged as its turn comes." },
      { at: "capture", text: "Jobs fetch the orders at a pace the shop system can handle." },
      { at: "vault", text: "Every order is saved." },
    ],
  },
  missed: {
    label: "Lose a message",
    parcels: 1,
    steps: [
      { at: "source", text: "A purchase changes, but its message never arrives.", keep: 0 },
      { at: "source", text: "An hourly check compares recent purchases with the saved ones, and finds the gap." },
      { at: "queue", text: "It sends a new message, which joins the line like any other." },
      { at: "receipt", text: "It is logged, and a job is created for it." },
      { at: "capture", text: "The job fetches the full purchase." },
      { at: "vault", text: "The missed purchase is saved." },
    ],
  },
  plan: {
    label: "Plan a purchase",
    parcels: 1,
    steps: [
      { at: "planning", text: "The planning tool sends a purchase to place." },
      { at: "queue", text: "It waits in line like any other message." },
      { at: "receipt", text: "It is logged. It already has its details, so it skips Inspection." },
      { at: "transform", text: "It is checked and rebuilt in the shape the shop system needs." },
      { at: "dispatch", text: "It is sent out." },
      { at: "source", text: "The purchase order is created in the shop system." },
    ],
  },
} satisfies Record<string, Scenario>;

export type ScenarioId = keyof typeof SCENARIOS;

/**
 * Where the parcels are right now. components/Pipeline.tsx moves them with GSAP
 * and lib/scene.ts draws them. Positions are in grid cells.
 */
export const MOST_PARCELS = 6;
export const parcels = Array.from({ length: MOST_PARCELS }, () => ({ x: 0, y: 0, z: 0, size: 0, failed: 0 }));

/** Where parcel i rests at a station: side by side in threes, then stacked. */
export function restingPlace(at: StationId, i: number, count: number) {
  const { place: [x, z], top } = STATIONS[at];
  const inRow = Math.min(3, count);
  return { x: x + ((i % 3) - (inRow - 1) / 2) * 2.3, y: top + Math.floor(i / 3) * 2.3, z };
}
