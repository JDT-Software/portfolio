import { expect, it } from "vitest";
import { COMPONENTS, STEPS } from "./pipeline";

it("follows the real route for webhook-driven ingestion", () => {
  expect(STEPS.map((s) => s.at)).toEqual(["erp", "queue", "log", "capture", "database", "transform", "dispatch"]);
});

it("says that both later stages are skipped", () => {
  STEPS.filter(({ at }) => at === "transform" || at === "dispatch").forEach(({ text }) => expect(text).toMatch(/skipped/));
});

it("writes every step as one sentence", () => {
  for (const { text } of STEPS) expect(text).toMatch(/^[^.]+\.$/);
});

it("stands seven components in a line, evenly spaced, with the database in front", () => {
  const { database, ...line } = COMPONENTS;
  const places = Object.values(line).map((c) => c.place);
  expect(places).toHaveLength(7);
  places.slice(1).forEach(([x, z], i) => expect([x - places[i][0], z]).toEqual([8, places[0][1]]));
  expect(database.place[1]).toBeGreaterThan(places[0][1]);
});
