import { describe, expect, it } from "vitest";
import { CRATE, FRUIT, LANES, LIFE, SCANNER, SPACING, TRUCK_X, journey, truckAt } from "./sorter";

const ages = Array.from({ length: Math.floor(LIFE / 0.02) }, (_, i) => i * 0.02);
const all = FRUIT.map((fruit, i) => [i, fruit] as const);
const good = all.filter(([, { fault }]) => !fault);
const bad = all.filter(([, { fault }]) => fault);

it("sends some good and some faulty fruit, and uses every lane", () => {
  expect(bad.length).toBeGreaterThan(1);
  expect(new Set(good.map(([, { lane }]) => lane)).size).toBe(LANES.length);
  expect(FRUIT.length * SPACING).toBeCloseTo(LIFE); // so the line never has a gap
});

it.each(all)("fruit %i never jumps", (i) => {
  ages.slice(1).forEach((age) => {
    const [a, b] = [journey(i, age - 0.02), journey(i, age)];
    expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), `at ${age}`).toBeLessThan(1);
  });
});

describe("good fruit", () => {
  it.each(good)("%i becomes data only once it has been scanned", (i) => {
    ages.forEach((age) => {
      const { x, digital } = journey(i, age);
      if (x < SCANNER) expect(digital).toBe(0);
    });
    expect(journey(i, FRUIT[i].leaves).digital).toBe(1);
  });

  it.each(good)("%i lands in the truck for its size", (i, { lane, leaves }) => {
    const { x, z } = journey(i, leaves);
    expect(Math.abs(x - TRUCK_X)).toBeLessThan(2.5);
    expect(Math.abs(z - LANES[lane].z)).toBeLessThan(2.5);
  });
});

describe("faulty fruit", () => {
  it.each(bad)("%i stays fruit and is kicked into the crate", (i) => {
    expect(ages.every((age) => journey(i, age).digital === 0)).toBe(true);
    const { x, z } = journey(i, 12);
    expect(Math.abs(x - CRATE.x)).toBeLessThan(2.5);
    expect(Math.abs(z - CRATE.z)).toBeLessThan(2.5);
  });
});

describe("the trucks", () => {
  it.each(good)("are waiting when box %i lands, and carry it away", (i, { lane, lands, leaves }) => {
    const start = i * SPACING;
    expect(truckAt(lane, start + lands).x).toBeCloseTo(0, 1);
    expect(truckAt(lane, start + leaves).x).toBeCloseTo(0, 1);
    const moving = leaves + 1;
    expect(truckAt(lane, start + moving).x).toBeGreaterThan(5);
    expect(journey(i, moving).x - journey(i, leaves).x).toBeCloseTo(truckAt(lane, start + moving).x);
    expect(leaves + 2).toBeLessThan(LIFE); // gone before the same fruit drops again
  });

  it("never carry two boxes in the same corner", () => {
    good.forEach(([i, a]) => good.forEach(([j, b]) => {
      const sameTrip = i < j && a.lane === b.lane && Math.abs((i * SPACING + a.leaves - j * SPACING - b.leaves) % LIFE) < 0.01;
      if (sameTrip) expect(a.slot).not.toBe(b.slot);
    }));
  });
});
