import { expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { Pipeline } from "./Pipeline";
import { SCENARIOS } from "@/lib/pipeline";

const steps = () => within(screen.getByRole("list", { name: "Steps" })).getAllByRole("listitem");

it("explains the order route before anything is pressed", () => {
  render(<Pipeline />);
  expect(steps()).toHaveLength(SCENARIOS.order.steps.length);
  expect(steps()[0]).toHaveTextContent("Shop system");
});

it("shows the steps of the parcel that was sent", () => {
  render(<Pipeline />);
  fireEvent.click(screen.getByRole("button", { name: "Break a station" }));
  expect(steps()).toHaveLength(SCENARIOS.fail.steps.length);
  expect(screen.getByRole("button", { name: "Break a station" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "Send an order" })).toHaveAttribute("aria-pressed", "false");
});

it("switches the station names to the engineering terms and back", () => {
  render(<Pipeline />);
  const toggle = screen.getByRole("button", { name: "Show real terms" });
  fireEvent.click(toggle);
  expect(steps()[1]).toHaveTextContent("Message queue");
  expect(document.documentElement).toHaveAttribute("data-terms");
  fireEvent.click(toggle);
  expect(steps()[1]).toHaveTextContent("Loading dock");
  expect(document.documentElement).not.toHaveAttribute("data-terms");
});
