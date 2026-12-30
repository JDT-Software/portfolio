import { afterEach, describe, expect, it } from "vitest";
import { CHOMPER, catchChomper, chompAt, chomper, leftOf } from "./chomper";

afterEach(() => { catchChomper().progress(1).kill(); });
const around = Array.from({ length: 60 }, (_, i) => (i / 60) * Math.PI * 2);
const left = (mouth: number) => around.filter((a) => leftOf(Math.cos(a) * 5, Math.sin(a) * 5, mouth) > 0).length;

describe("the chomper", () => {
  it("opens and closes its mouth while it eats", () => {
    const mouths = Array.from({ length: 100 }, (_, i) => chompAt(i / 50).mouth);
    expect(Math.min(...mouths)).toBeLessThan(0.05);
    expect(Math.max(...mouths)).toBeGreaterThan(0.7);
  });

  it("only swallows a dot once it is inside", () => {
    for (let t = 0; t < 2; t += 0.01) {
      const [next, ...rest] = chompAt(t).dots;
      if (next.x < CHOMPER.radius - 1) expect(leftOf(next.x, 0, chompAt(t).mouth) < 1 || next.x < CHOMPER.radius - 4).toBe(true);
      rest.forEach((dot) => expect(dot.x).toBeGreaterThan(CHOMPER.radius));
    }
  });

  it("folds away until nothing is left, then comes back whole", () => {
    const show = catchChomper().pause();
    let before = around.length;
    let gone = false;
    for (let t = 0.5; t < show.duration() && !gone; t += 0.02) {
      show.time(t);
      const now = left(chompAt(0).mouth);
      expect(now).toBeLessThanOrEqual(before);
      before = now;
      gone = now === 0;
    }
    expect(gone).toBe(true);
    show.time(show.duration());
    expect(chomper).toMatchObject({ facing: 0, fold: 0, burst: 1, size: 1, dots: 1 });
  });

  it("cannot be caught twice at once", () => {
    const first = catchChomper();
    first.time(0.5);
    expect(catchChomper()).toBe(first);
  });
});
