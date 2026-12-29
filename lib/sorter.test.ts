import { describe, expect, it } from "vitest";
import { LANES, fruitAt } from "./sorter";

describe.each(LANES.map((lane, i) => [i, lane] as const))("lane %i", (i, lane) => {
  it("starts every fruit on the same belt", () => {
    expect(fruitAt(0, i)).toMatchObject({ x: -17, z: 0 });
  });

  it("ends in its own bin, below the belt", () => {
    const end = fruitAt(1, i);
    expect(end.z).toBe(lane.z);
    expect(end.y).toBeLessThan(fruitAt(0.5, i).y);
  });

  it("never jumps", () => {
    for (let s = 0; s < 1; s += 0.01) {
      const [a, b] = [fruitAt(s, i), fruitAt(s + 0.01, i)];
      expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(1);
    }
  });
});

it("sorts by size: each lane takes bigger fruit than the one before", () => {
  const sizes = LANES.map((lane) => lane.size);
  expect(sizes).toEqual([...sizes].sort((a, b) => a - b));
  expect(new Set(sizes).size).toBe(LANES.length);
});
