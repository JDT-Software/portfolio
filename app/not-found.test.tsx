import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import NotFound from "./not-found";

it("offers a way back", () => {
  render(<NotFound />);
  expect(screen.getByRole("link", { name: "Go to the home page" })).toHaveAttribute("href", "/");
});
