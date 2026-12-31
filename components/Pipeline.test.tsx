import { expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { Pipeline } from "./Pipeline";
import { INBOUND_STEPS } from "@/lib/inbound";
import { COMPONENTS, STEPS, type Step } from "@/lib/pipeline";

const words = () => within(screen.getByRole("list", { name: "Steps" })).getAllByRole("listitem").map((item) => item.textContent);
const expected = (steps: Step[]) => steps.map(({ at, text }) => `${COMPONENTS[at].name}: ${text}`);

it("explains the normal flow first", () => {
  render(<Pipeline />);
  expect(words()).toEqual(expected(STEPS));
});

it("switches to the inverse flow and back", () => {
  render(<Pipeline />);
  fireEvent.click(screen.getByRole("button", { name: "Show inverse flow" }));
  expect(words()).toEqual(expected(INBOUND_STEPS));
  fireEvent.click(screen.getByRole("button", { name: "Show normal flow" }));
  expect(words()).toEqual(expected(STEPS));
});

it("numbers the steps, for phones that show one at a time", () => {
  render(<Pipeline />);
  const items = within(screen.getByRole("list", { name: "Steps" })).getAllByRole("listitem");
  expect(items[1]).toHaveAttribute("data-step", `2 of ${STEPS.length}`);
});
