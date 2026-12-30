import { expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { PaidOrder } from "./PaidOrder";
import { ORDER_STEPS, STATIONS } from "@/lib/order";

it("explains the paid order in words", () => {
  render(<PaidOrder />);
  const items = within(screen.getByRole("list", { name: "Steps" })).getAllByRole("listitem");
  expect(items.map((item) => item.textContent)).toEqual(ORDER_STEPS.map(({ at, text }) => `${STATIONS[at].name}: ${text}`));
});
