import { describe, expect, it } from "vitest";
import { currentAt, restAt } from "./stops";

// Three sections: one that fits the screen, a long one to read, and another that fits.
const stops = [{ from: 0, to: 0 }, { from: 1000, to: 1600 }, { from: 2600, to: 2600 }];

describe("restAt", () => {
  it("leaves the reader alone inside a section", () => {
    for (const y of [0, 1000, 1300, 1600, 2600]) expect(restAt(y, stops, 1)).toBe(y);
  });

  it("goes on to the next section in the direction of the scroll", () => {
    expect(restAt(400, stops, 1)).toBe(1000);
    expect(restAt(2000, stops, 1)).toBe(2600);
    expect(restAt(2000, stops, -1)).toBe(1600);
  });

  it("goes back to the current section after only a nudge", () => {
    expect(restAt(1650, stops, 1)).toBe(1600);
    expect(restAt(2550, stops, -1)).toBe(2600);
  });

  it("does nothing past the last section, or without any", () => {
    expect(restAt(2700, stops, 1)).toBe(2700);
    expect(restAt(50, [], 1)).toBe(50);
  });
});

it("knows which section is on screen", () => {
  expect([0, 400, 600, 1600, 2000, 2200, 9999].map((y) => currentAt(y, stops))).toEqual([0, 0, 1, 1, 1, 2, 2]);
});
