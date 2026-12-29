import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Fill, Photo, Quote } from "./Fill";

describe("Stubs", () => {
  it("say what is missing, and give way to the real words", () => {
    const { container, rerender } = render(<Fill value={{ stub: "the result" }} />);
    expect(container.querySelector(".stub")).toHaveTextContent("To add: the result");
    rerender(<Fill value="Real words." />);
    expect(container.querySelector(".stub")).toBeNull();
    expect(screen.getByText("Real words.")).toBeInTheDocument();
  });

  it("give way to a real photo, with its description", () => {
    const { container } = render(<Photo photo={{ src: "/images/me.webp", alt: "Jacques at a desk" }} />);
    expect(screen.getByRole("img", { name: "Jacques at a desk" })).toBeInTheDocument();
    expect(container.querySelector(".stub")).toBeNull();
  });

  it("give way to a real quote, with who said it", () => {
    render(<Quote quote={{ text: "Great work.", name: "A. Person", role: "Senior developer" }} />);
    expect(screen.getByText("Great work.")).toBeInTheDocument();
    expect(screen.getByText("A. Person, Senior developer")).toBeInTheDocument();
  });
});
