import { expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Chomper } from "./Chomper";
import { catchChomper, chomper } from "@/lib/chomper";

it("folds the dot-eater away when it is caught", () => {
  render(<Chomper />);
  fireEvent.click(screen.getByRole("button", { name: "Catch the dot-eater" }));
  const show = catchChomper(); // already running, so this is the same one
  show.time(1.5);
  expect(chomper.fold).toBeGreaterThan(0.5);
  show.progress(1).kill();
});
