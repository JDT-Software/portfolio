import { afterEach, expect, it, vi } from "vitest";
import { measureStops } from "./stops";

afterEach(() => { vi.unstubAllGlobals(); document.body.innerHTML = ""; });

it("rests a phone on the shape, with the words under the section's own top padding", () => {
  vi.stubGlobal("innerWidth", 390);
  vi.stubGlobal("innerHeight", 600);
  vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(5000);
  document.body.innerHTML = '<section></section><section style="padding-top: 250px"><div></div></section>';
  const sections = [...document.querySelectorAll("section")];
  vi.spyOn(sections[1].firstElementChild!, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 1250, 390, 200));
  expect(measureStops(sections)[1].from).toBe(1000); // the top of the section
});
