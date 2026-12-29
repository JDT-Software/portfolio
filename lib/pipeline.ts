/**
 * The event pipeline: a simplified, anonymous model of a real integration.
 * Every route and technique here follows the real code, so check with Jacques
 * before changing them. The data is made up. Name no client, vendor or region.
 */
export type ComponentId = "source" | "queue" | "receipt" | "capture" | "planning" | "dispatch" | "transform" | "database";

export interface PipelineComponent {
  name: string;
  /** Centre of the component on the grid (x, z), and how high an event rests above it. */
  place: [x: number, z: number];
  top: number;
}

export const COMPONENTS: Record<ComponentId, PipelineComponent> = {
  source: { name: "Source system", place: [-15, -7], top: 6 },
  queue: { name: "Message queue", place: [-5, -7], top: 2.2 },
  receipt: { name: "Event receipt", place: [5, -7], top: 6.5 },
  capture: { name: "Data capture", place: [15, -7], top: 6.5 },
  database: { name: "Database", place: [15, 7], top: 7.5 },
  transform: { name: "Transform", place: [5, 7], top: 6.5 },
  dispatch: { name: "Dispatch", place: [-5, 7], top: 6.5 },
  planning: { name: "Planning system", place: [-15, 7], top: 6 },
};

export interface Step {
  at: ComponentId;
  text: string;
  /** How many events are still there after this step. Everything, unless it says so. */
  keep?: number;
  failed?: boolean;
}

export interface Scenario {
  label: string;
  events: number;
  steps: Step[];
}

export const SCENARIOS = {
  webhook: {
    label: "Webhook ingestion",
    events: 1,
    steps: [
      { at: "source", text: "A webhook reports that an order changed." },
      { at: "queue", text: "The message is queued, so receiving is decoupled from processing." },
      { at: "receipt", text: "The event is recorded and a background job is enqueued." },
      { at: "capture", text: "The job fetches the full order from the source system's API." },
      { at: "database", text: "The order is upserted, and the transform and dispatch stages are skipped." },
    ],
  },
  duplicate: {
    label: "Duplicate delivery",
    events: 2,
    steps: [
      { at: "source", text: "Two webhooks arrive for the same order." },
      { at: "queue", text: "Both messages are queued." },
      { at: "receipt", text: "Each event is recorded and gets its own job." },
      { at: "capture", text: "The first job fetches the current order." },
      { at: "capture", text: "Idempotent handling skips the second job, because that fetch already covers its event.", keep: 1 },
      { at: "database", text: "The upsert leaves a single order record." },
    ],
  },
  failure: {
    label: "Failure and retry",
    events: 1,
    steps: [
      { at: "source", text: "A webhook reports that an order changed." },
      { at: "queue", text: "The message is queued." },
      { at: "receipt", text: "The event is recorded and a job is enqueued." },
      { at: "capture", text: "The API call fails, and the event is marked as failed at this stage.", failed: true },
      { at: "capture", text: "A scheduled job retries it from the failed stage, up to a retry limit." },
      { at: "database", text: "The retry succeeds and the order is upserted." },
    ],
  },
  burst: {
    label: "Burst load",
    events: 6,
    steps: [
      { at: "source", text: "Many orders change at once, and each one sends a webhook." },
      { at: "queue", text: "The queue buffers the burst." },
      { at: "receipt", text: "Each event is recorded and its job joins the backlog." },
      { at: "capture", text: "A fixed number of workers drains the backlog, with rate-limited API calls." },
      { at: "database", text: "Every order is upserted." },
    ],
  },
  reconciliation: {
    label: "Reconciliation",
    events: 1,
    steps: [
      { at: "source", text: "A purchase order changes, but its webhook never arrives.", keep: 0 },
      { at: "source", text: "An hourly reconciliation job compares recent purchase orders with the stored ones." },
      { at: "queue", text: "It publishes a new message for each missing or outdated one." },
      { at: "receipt", text: "The event is recorded and a job is enqueued." },
      { at: "capture", text: "The job fetches the full purchase order." },
      { at: "database", text: "The upsert closes the gap." },
    ],
  },
  purchase: {
    label: "Purchase order creation",
    events: 1,
    steps: [
      { at: "planning", text: "The planning system sends its recommended orders." },
      { at: "queue", text: "The message is queued." },
      { at: "receipt", text: "The event is recorded, and data capture is skipped because the payload is complete." },
      { at: "transform", text: "The job validates the lines, groups them by supplier and prices them from past orders." },
      { at: "dispatch", text: "Completed steps are recorded in a cache, so a retry skips them." },
      { at: "source", text: "Draft purchase orders are created for approval." },
    ],
  },
  export: {
    label: "Nightly export",
    events: 1,
    steps: [
      { at: "database", text: "The export starts once the nightly sync has finished." },
      { at: "transform", text: "The job builds the export files and stores them." },
      { at: "dispatch", text: "The SFTP upload fails, and the event is marked as failed at this stage.", failed: true },
      { at: "dispatch", text: "The retry uploads the stored files without rebuilding them." },
      { at: "planning", text: "The planning system receives the files." },
    ],
  },
} satisfies Record<string, Scenario>;

export type ScenarioId = keyof typeof SCENARIOS;

/**
 * Where the events are right now. components/Pipeline.tsx moves them with GSAP
 * and lib/scene.ts draws them. Positions are in grid cells.
 */
export const MOST_EVENTS = 6;
export const events = Array.from({ length: MOST_EVENTS }, () => ({ x: 0, y: 0, z: 0, size: 0, failed: 0 }));

/** Where event i rests at a component: side by side in threes, then stacked. */
export function restingPlace(at: ComponentId, i: number, count: number) {
  const { place: [x, z], top } = COMPONENTS[at];
  const inRow = Math.min(3, count);
  return { x: x + ((i % 3) - (inRow - 1) / 2) * 2.3, y: top + Math.floor(i / 3) * 2.3, z };
}
