import { describe, expect, it } from "vitest";
import { FORMATIONS } from "./formations";
import { BELT, COMPONENTS, STEPS, event, record, type ComponentId } from "./pipeline";
import { playFlow } from "./playFlow";

const { positions, cells } = FORMATIONS.find((f) => f.name === "pipeline")!;
/** Is there a block with its top at this height under the point? And is the space above it free? */
const block = (x: number, y: number, z: number) => {
  for (let i = 0; i < cells * 3; i += 3) {
    if (Math.abs(positions[i] - x) <= 0.51 && Math.abs(positions[i + 1] - y) <= 0.01 && Math.abs(positions[i + 2] - z) <= 0.51) return true;
  }
  return false;
};

/** Plays one pass, looking at the cubes along the way. */
function run(look: () => void = () => {}, onStep: (step: number) => void = () => {}) {
  const timeline = playFlow(onStep).pause();
  for (let t = 0; t < timeline.duration(); t += 0.04) { timeline.time(t); look(); }
  timeline.time(timeline.duration());
  look();
  return timeline;
}

describe("playFlow", () => {
  it("reaches every step in order", () => {
    const steps: number[] = [];
    run(undefined, (step) => steps.push(step));
    expect(steps).toEqual(STEPS.map((_, i) => i));
  });

  it("stops at every stage of the line, and never reaches the planning system", () => {
    const stops = new Set<number>();
    let [last, furthest] = [NaN, -Infinity];
    run(() => {
      if (event.size > 0.5 && Math.abs(event.x - last) < 0.001) stops.add(Math.round(event.x));
      last = event.x;
      furthest = Math.max(furthest, event.x);
    });
    const line: ComponentId[] = ["erp", "queue", "log", "capture", "transform", "dispatch"];
    line.forEach((id) => expect(stops).toContain(COMPONENTS[id].place[0]));
    expect(furthest).toBeCloseTo(COMPONENTS.dispatch.place[0]);
  });

  it("keeps both cubes on a belt, with nothing in their way", () => {
    run(() => [event, record].forEach(({ x, y, z, size }) => {
      if (size < 0.5 || y !== BELT) return;
      expect(block(x, -1, z)).toBe(true);
      if (x > COMPONENTS.erp.place[0] + 3 && Math.abs(x - COMPONENTS.database.place[0]) > 3) expect(block(x, 0, z)).toBe(false);
    }));
  });

  it("grows at data capture, and only fades once its record is saved", () => {
    run(() => {
      if (event.size > 0.9) expect(event.x).toBeGreaterThanOrEqual(COMPONENTS.capture.place[0]);
      if (record.size > 0) expect(event.faded).toBe(0);
    });
  });

  it("drops the record into the database, and finishes the event", () => {
    run();
    expect([record.x, record.z]).toEqual(COMPONENTS.database.place);
    expect([record.size, event.size]).toEqual([0, 0]);
  });

  it("starts again with the next event", () => {
    const timeline = run();
    timeline.totalTime(timeline.duration() + 1 + 0.8);
    expect(event).toMatchObject({ x: COMPONENTS.erp.place[0], faded: 0 });
    expect(event.size).toBeCloseTo(0.75);
  });
});
