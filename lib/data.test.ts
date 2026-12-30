import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { TUISWYS } from "./data";

it("has a picture in public/ for every page of the Tuiswys book", () => {
  expect(TUISWYS.pages).toHaveLength(3);
  for (const picture of [...TUISWYS.pages, TUISWYS.screenshot]) expect(existsSync(`public${picture}`), picture).toBe(true);
});
