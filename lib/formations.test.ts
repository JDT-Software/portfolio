import { describe, expect, it } from "vitest";
import { BLOCKS, FORMATIONS } from "./formations";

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
  expect(FORMATIONS.map((f) => f.name)).toEqual(["csharp", "screen", "system", "landscape", "sorting", "envelope"]);
});
