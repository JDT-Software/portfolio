import { describe, expect, it } from "vitest";
import { COMPONENTS, SCENARIOS, type ScenarioId } from "./pipeline";

const route = (id: ScenarioId) => SCENARIOS[id].steps.map((s) => s.at).filter((at, i, all) => at !== all[i - 1]);
const ingestion = ["source", "queue", "receipt", "capture", "database"];

describe("routes match the real system", () => {
  it("stores an ingested event without transforming or dispatching it", () => {
    expect(route("webhook")).toEqual(ingestion);
  });

  it("creates purchase orders in the source system without capturing data", () => {
    expect(route("purchase")).toEqual(["planning", "queue", "receipt", "transform", "dispatch", "source"]);
  });

  it("skips a duplicate event at data capture", () => {
    const { events, steps } = SCENARIOS.duplicate;
    expect(events).toBe(2);
    expect(steps.find((s) => s.keep === 1)?.at).toBe("capture");
  });

  it("retries a failed job from the stage that failed", () => {
    const { steps } = SCENARIOS.failure;
    const failed = steps.findIndex((s) => s.failed);
    expect(steps[failed].at).toBe("capture");
    expect(steps[failed + 1].at).toBe("capture");
    expect(route("failure")).toEqual(ingestion);
  });

  it("puts a missed event back through the queue", () => {
    expect(SCENARIOS.reconciliation.steps[0].keep).toBe(0);
    expect(route("reconciliation")).toEqual(ingestion);
  });

  it("retries a failed export upload without building the files again", () => {
    const { steps } = SCENARIOS.export;
    expect(route("export")).toEqual(["database", "transform", "dispatch", "planning"]);
    const failed = steps.findIndex((s) => s.failed);
    expect(steps[failed].at).toBe("dispatch");
    expect(steps[failed + 1].at).toBe("dispatch");
  });
});

it("writes every step as one sentence", () => {
  for (const { steps } of Object.values(SCENARIOS)) {
    for (const { text } of steps) expect(text).toMatch(/^[^.]+\.$/);
  }
});

it("gives every component a place of its own", () => {
  const places = Object.values(COMPONENTS).map((c) => c.place.join());
  expect(new Set(places).size).toBe(8);
});
