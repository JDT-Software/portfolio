import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import HomePage from "./page";
import { FORMATIONS } from "@/lib/formations";

const names = (level: number) => screen.getAllByRole("heading", { level }).map((h) => h.textContent);

describe("Home page", () => {
  it("tells the whole story in readable text, without the 3D scene", () => {
    render(<HomePage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Jacques du Toit");
    expect(names(2)).toEqual(["Before code", "Junior Backend Engineer, Webwiser", "Tuiswys", "Tuiswys order flow", "About me", "Get in touch"]);
    expect(screen.getByRole("link", { name: "Visit Tuiswys" })).toHaveAttribute("href", "https://tuiswys.com");
    expect(screen.queryByText(/automated tests/)).not.toBeInTheDocument();
    expect(screen.getByText(/I used to be a production manager in the citrus export industry/)).toBeInTheDocument();
  });

  it("tells the packhouse story before the job, with the event pipeline right after the main project", () => {
    const { container } = render(<HomePage />);
    const work = within(container.querySelector<HTMLElement>("#work")!);
    expect(work.getByText("Junior Backend Engineer, Webwiser")).toBeInTheDocument();
    expect(work.getByText("March 2026 to now")).toBeInTheDocument();
    expect(names(3)).toEqual([
      "ERP and supply chain planning integration", "Event-driven integration middleware", "Archiving, vouchers and order flows", "Second store support",
    ]);
    expect(work.getAllByRole("listitem")).toHaveLength(6);
    expect(work.getByText("The problem")).toBeInTheDocument();
    expect(work.queryByText("The result")).not.toBeInTheDocument(); // none given for this project
  });

  it("has a section for every 3D shape, in the same order", () => {
    const { container } = render(<HomePage />);
    const shapes = [...container.querySelectorAll<HTMLElement>("[data-shape]")].map((s) => s.dataset.shape);
    expect(shapes).toEqual(FORMATIONS.map((f) => f.name));
  });

  it("marks everything that Jacques still has to supply", () => {
    const { container } = render(<HomePage />);
    const stubs = [...container.querySelectorAll(".stub")].map((s) => s.textContent);
    expect(stubs.length).toBeGreaterThan(0);
    expect(stubs.every((text) => text?.startsWith("To add: "))).toBe(true);
  });

  it("has the places the menu links to", () => {
    const { container } = render(<HomePage />);
    expect(container.querySelector("#work")).toHaveTextContent("Junior Backend Engineer, Webwiser");
    expect(container.querySelector("#contact")).toHaveTextContent("Get in touch");
  });
});
