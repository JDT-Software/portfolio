import { BELT, type PipelineComponent } from "./pipeline";

/**
 * What happens when someone buys a download from Tuiswys: a simplified model,
 * traced through the real code. Check with Jacques before changing the route.
 * Name no vendor, and show the normal flow only.
 */
export type StationId = "shop" | "provider" | "api" | "database" | "customer";

export const STATIONS: Record<StationId, PipelineComponent> = {
  shop: { name: "Shop", place: [-20, 0], height: 5 },
  provider: { name: "Payment provider", place: [-11, 0], height: 7 },
  api: { name: "API", place: [0, 0], height: 5 },
  database: { name: "Database", place: [11, 0], height: 4 },
  customer: { name: "Customer", place: [20, 0], height: 7 },
};
/**
 * The barriers across the API, one for each check a payment must pass: complete,
 * signature, merchant, sender, confirmed by the provider, not a repeat, amount.
 */
export const GATES = [-6, -4, -2, 0, 2, 4, 6];
export const MAILBOX = { x: STATIONS.customer.place[0], y: 2.5, z: 3 }; // in front of the customer's house

export const ORDER_STEPS: { at: StationId; text: string }[] = [
  { at: "shop", text: "A customer picks a PDF and checks out." },
  { at: "provider", text: "The customer pays here, so the shop never sees the card." },
  { at: "api", text: "The payment has to pass seven checks before the order counts as paid." },
  { at: "database", text: "The paid order, download access and receipt email are saved in one go." },
  { at: "customer", text: "A background worker sends the receipt, and the PDF is ready to download." },
];

/** What the scene shows right now. lib/playOrder.ts moves these with GSAP and lib/scene.ts draws them. y is the underside. */
const cube = () => ({ x: 0, y: BELT, z: 0, size: 0, faded: 0, squash: 0 });
const sheet = () => ({ x: 0, y: 0, z: 0, size: 0, spin: 0 });
export const order = cube();
/** The paid order, the download access and the receipt email. */
export const saved = [cube(), cube(), cube()];
export const letter = sheet();
export const pdf = sheet();
export const gates = GATES.map(() => ({ open: 0 }));
export const orderRipples = Array.from({ length: 3 }, () => ({ x: 0, z: 0, force: 1, t: 1 }));
export const orderSparks = Array.from({ length: 3 }, () => ({ x: 0, y: 0, z: 0, t: 1 }));
