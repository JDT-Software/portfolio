import { describe, expect, it } from "vitest";
import { BLOCKS, FORMATIONS, foldCover } from "./formations";

describe.each(FORMATIONS.map((f) => [f.name, f] as const))("%s", (_, f) => {
  it("gives every block a place and a colour", () => {
    expect(f.positions).toHaveLength(BLOCKS * 3);
    expect(f.colors).toHaveLength(BLOCKS * 3);
    expect([...f.positions, ...f.colors].every(Number.isFinite)).toBe(true);
  });

  it("is drawn whole, with no cells left over", () => {
    expect(f.cells).toBeGreaterThan(400);
    expect(f.cells).toBeLessThanOrEqual(BLOCKS);
  });
});

it("has one shape per section of the page, in order", () => {
  expect(FORMATIONS.map((f) => f.name)).toEqual(["chomper", "sorter", "landscape", "pipeline", "landscape", "book", "system", "landscape", "envelope"]);
});

describe("the book's cover", () => {
  it("stays where it is when the book is open", () => {
    expect(foldCover(-10, 0, 0)).toEqual([-10, 0]);
  });

  it("lies in front of the right-hand page when the book is closed", () => {
    const [x, z] = foldCover(-10, 0, Math.PI);
    expect(x).toBeCloseTo(10);
    expect(z).toBeGreaterThan(1);
  });
});
