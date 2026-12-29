import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Header } from "./Header";

it("links home, to the work and to the contact details", () => {
  render(<Header />);
  expect(screen.getByRole("link", { name: "Jacques du Toit" })).toHaveAttribute("href", "#content");
  expect(screen.getByRole("link", { name: "View work" })).toHaveAttribute("href", "#work");
  expect(screen.getByRole("link", { name: "Get in touch" })).toHaveAttribute("href", "#contact");
});
