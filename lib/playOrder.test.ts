import { describe, expect, it } from "vitest";
import { UNDER_THE_HOOD } from "./data";
import { GATES, MAILBOX, ORDER_STEPS, STATIONS, gates, letter, order, pdf, saved } from "./order";
import { playOrder } from "./playOrder";

/** Plays one pass, looking at everything along the way. */
function run(look: () => void = () => {}, onStep: (step: number) => void = () => {}) {
  const timeline = playOrder(onStep).pause();
  for (let t = 0; t < timeline.duration(); t += 0.02) { timeline.time(t); look(); }
  timeline.time(timeline.duration());
}

it("goes from the shop to the customer", () => {
  expect(ORDER_STEPS.map((s) => s.at)).toEqual(["shop", "provider", "api", "database", "customer"]);
});

it("says each step in one short sentence, and names no vendor", () => {
  const words = [UNDER_THE_HOOD.text, ...ORDER_STEPS.map((s) => s.text), ...Object.values(STATIONS).map((s) => s.name)];
  for (const { text } of ORDER_STEPS) expect(text).toMatch(/^[^.]{1,80}\.$/);
  expect(words.join(" ")).not.toMatch(/payfast|auth0|resend|cloudflare|caddy|github/i);
});

describe("playOrder", () => {
  it("reaches every step in order", () => {
    const steps: number[] = [];
    run(undefined, (step) => steps.push(step));
    expect(steps).toEqual(ORDER_STEPS.map((_, i) => i));
  });

  it("lifts all seven barriers, and never drives through a closed one", () => {
    expect(GATES).toHaveLength(7);
    const lifted = new Set<number>();
    run(() => GATES.forEach((gate, i) => {
      if (gates[i].open > 0.9) lifted.add(i);
      if (order.size > 0.5 && order.y < 1 && Math.abs(order.x - gate) < 0.6) expect(gates[i].open).toBeGreaterThan(0.6);
    }));
    expect(lifted.size).toBe(7);
  });

  it("saves the order, the access and the receipt at the same moment", () => {
    let [apart, dropped] = [false, false];
    run(() => {
      if (saved.every((part) => part.size === 1)) {
        apart ||= saved[2].x - saved[0].x > 4;
        expect(new Set(saved.map((part) => part.y.toFixed(3))).size).toBe(1);
      }
      if (apart && saved.every((part) => part.size === 0)) dropped = true;
      if (letter.size > 0) expect(dropped).toBe(true); // nothing is sent before it is saved
    });
    expect([apart, dropped]).toEqual([true, true]);
  });

  it("delivers the receipt, then the PDF, and leaves nothing behind", () => {
    let shown = 0;
    run(() => { shown = Math.max(shown, pdf.size); });
    expect(shown).toBeGreaterThanOrEqual(1);
    expect(letter).toMatchObject({ ...MAILBOX });
    [order, ...saved, letter, pdf].forEach((thing) => expect(thing.size).toBeCloseTo(0));
  });
});
