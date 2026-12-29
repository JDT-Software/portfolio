import { expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { Pipeline } from "./Pipeline";
import { SCENARIOS } from "@/lib/pipeline";

const steps = () => within(screen.getByRole("list", { name: "Steps" })).getAllByRole("listitem");

it("explains webhook ingestion before anything is pressed", () => {
  render(<Pipeline />);
  expect(steps()).toHaveLength(SCENARIOS.webhook.steps.length);
  expect(steps()[0]).toHaveTextContent("Source system");
});

it("offers every scenario, and nothing else", () => {
  render(<Pipeline />);
  expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual([
    "Webhook ingestion", "Duplicate delivery", "Failure and retry", "Burst load", "Reconciliation",
    "Purchase order creation", "Nightly export",
  ]);
});

it("shows the steps of the chosen scenario", () => {
  render(<Pipeline />);
  fireEvent.click(screen.getByRole("button", { name: "Nightly export" }));
  expect(steps()).toHaveLength(SCENARIOS.export.steps.length);
  expect(screen.getByRole("button", { name: "Nightly export" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "Webhook ingestion" })).toHaveAttribute("aria-pressed", "false");
});
