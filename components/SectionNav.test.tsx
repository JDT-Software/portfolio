import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import HomePage from "@/app/page";
import { SECTIONS } from "@/lib/data";
import { SectionNav } from "./SectionNav";

describe("SectionNav", () => {
  it("links to every section and marks the first as current", () => {
    render(<SectionNav />);
    const links = within(screen.getByRole("navigation", { name: "Sections" })).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(SECTIONS.map(({ id }) => `#${id}`));
    expect(links.filter((a) => a.getAttribute("aria-current"))).toEqual([links[0]]);
  });

  it("lists the page's sections, in the page's order", () => {
    const { container } = render(<HomePage />);
    const sections = [...container.querySelectorAll("[data-shape]")];
    expect(sections).toHaveLength(SECTIONS.length);
    SECTIONS.forEach(({ id }, i) => {
      const target = container.querySelector(`#${id}`);
      expect(target && sections[i].contains(target), id).toBe(true);
    });
  });
});
