import { describe, expect, it } from "vitest";
import { END, INBOUND_STEPS, LINES, MOST_BOXES, START, folders, inboundBoxes, lines, list, lookup } from "./inbound";
import { COMPONENTS, view } from "./pipeline";
import { playFlow } from "./playFlow";
import { playInbound } from "./playInbound";

/** Plays one pass, looking at everything along the way. */
function run(look: (step: number) => void = () => {}) {
  const steps: number[] = [];
  const timeline = playInbound((step) => steps.push(step)).pause();
  for (let t = 0; t < timeline.duration(); t += 0.02) { timeline.time(t); look(steps.at(-1) ?? -1); }
  timeline.time(timeline.duration());
  return steps;
}
const step = (at: string) => INBOUND_STEPS.findIndex((s) => s.at === at);

it("follows the real route from the SCP system to the ERP", () => {
  expect(INBOUND_STEPS.map((s) => s.at)).toEqual(["scp", "queue", "log", "capture", "transform", "database", "dispatch", "erp"]);
  for (const { text } of INBOUND_STEPS) expect(text).toMatch(/^[^.]+\.$/);
});

describe("playInbound", () => {
  it("reaches every step in order, from one end to the other", () => {
    expect(run()).toEqual(INBOUND_STEPS.map((_, i) => i));
    expect(START).toBeLessThan(COMPONENTS.queue.place[0]);
    expect(END).toBeGreaterThan(COMPONENTS.dispatch.place[0]);
  });

  it("fades only while data capture is skipped", () => {
    let most = 0;
    run((now) => {
      if (now === step("capture")) most = Math.max(most, list.faded);
      if (now < step("capture") || now > step("transform")) expect(list.faded).toBe(0);
    });
    expect(most).toBe(1);
  });

  it("prices every line only after the database has answered", () => {
    run(() => { if (lookup.fetched < 0.3) lines.forEach((line) => { if (folders[0].size === 0) expect(line.tag).toBe(0); }); });
  });

  it("sends each folder before its lines, and finishes one supplier before the next", () => {
    const landed: string[] = [];
    const note = (name: string, x: number, y: number, size: number) => {
      if (size === 1 && Math.abs(x - END) < 2 && y < 5.2 && !landed.includes(name)) landed.push(name);
    };
    run((now) => {
      if (now < step("dispatch")) return;
      folders.forEach((f, s) => note(`folder ${s}`, f.x, f.y, f.size));
      lines.forEach((l, i) => { if (l.loose === 1) note(`line ${i}`, l.x, l.y, l.size); });
    });
    expect(landed).toEqual([0, 1, 2].flatMap((s) => [`folder ${s}`, ...LINES.flatMap((supplier, i) => (supplier === s ? [`line ${i}`] : []))]));
  });

  it("stamps every folder as a draft, and leaves nothing behind", () => {
    let stamped = false;
    run(() => {
      stamped ||= folders.every((f) => f.stamp === 1 && f.size === 1);
      expect(inboundBoxes().length).toBeLessThanOrEqual(MOST_BOXES);
    });
    expect(stamped).toBe(true);
    expect(inboundBoxes()).toHaveLength(0);
  });

  it("turns the line round, and the normal flow turns it back", () => {
    playInbound(() => {}).kill();
    expect(view.inverse).toBe(true);
    playFlow(() => {}).kill();
    expect(view.inverse).toBe(false);
  });
});
