import { describe, expect, it } from "vitest";
import { SCENARIOS, STATIONS, type ScenarioId } from "./pipeline";

const route = (id: ScenarioId) => SCENARIOS[id].steps.map((s) => s.at).filter((at, i, all) => at !== all[i - 1]);

describe("routes match the real system", () => {
  it("saves an order without transforming or dispatching it", () => {
    expect(route("order")).toEqual(["source", "queue", "receipt", "capture", "vault"]);
  });

  it("sends a planned purchase back to the shop system without capturing it", () => {
    expect(route("plan")).toEqual(["planning", "queue", "receipt", "transform", "dispatch", "source"]);
  });

  it("saves two messages about one order once, and decides that at capture", () => {
    const { parcels, steps } = SCENARIOS.repeat;
    expect(parcels).toBe(2);
    expect(steps.find((s) => s.keep === 1)?.at).toBe("capture");
  });

  it("retries a failed job from the step that failed", () => {
    const { steps } = SCENARIOS.fail;
    const failed = steps.findIndex((s) => s.failed);
    expect(steps[failed].at).toBe("capture");
    expect(steps[failed + 1].at).toBe("capture");
    expect(steps.at(-1)?.at).toBe("vault");
  });

  it("sends a missed message through the queue again", () => {
    const { steps } = SCENARIOS.missed;
    expect(steps[0].keep).toBe(0);
    expect(route("missed")).toEqual(["source", "queue", "receipt", "capture", "vault"]);
  });
});

it("gives every station a place of its own", () => {
  const places = Object.values(STATIONS).map((s) => s.place.join());
  expect(new Set(places).size).toBe(places.length);
});
