import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import HomePage from "./page";
import { FORMATIONS } from "@/lib/formations";

describe("Home page", () => {
  it("tells the whole story in readable text, without the 3D scene", () => {
    render(<HomePage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("C# and .NET backend developer in Cape Town");
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Tuiswys", "Every order counts once", "Background", "Follow the parcel", "Get in touch",
    ]);
    expect(screen.getByRole("link", { name: "Visit Tuiswys" })).toHaveAttribute("href", "https://tuiswys.com");
    expect(screen.getByText(/Webwiser/)).toBeInTheDocument();
  });

  it("has a section for every 3D shape", () => {
    const { container } = render(<HomePage />);
    expect(container.querySelectorAll("[data-shape]")).toHaveLength(FORMATIONS.length);
  });

  it("has the places the menu links to", () => {
    const { container } = render(<HomePage />);
    expect(container.querySelector("#work")).toHaveTextContent("Tuiswys");
    expect(container.querySelector("#contact")).toHaveTextContent("Get in touch");
  });
});
