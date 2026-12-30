import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ContactLinks } from "./ContactLinks";

const contact = { email: "me@example.com", github: "https://github.com/me", linkedin: "https://linkedin.com/in/me" };

describe("ContactLinks", () => {
  it("always offers email", () => {
    render(<ContactLinks contact={contact} show={[]} />);
    expect(screen.getByRole("link", { name: "Email Jacques" })).toHaveAttribute("href", "mailto:me@example.com");
  });

  it("adds only the links it is asked for", () => {
    render(<ContactLinks contact={contact} show={["github"]} />);
    expect(screen.getByRole("link", { name: "Open GitHub" })).toHaveAttribute("href", contact.github);
    expect(screen.queryByRole("link", { name: "Open LinkedIn" })).not.toBeInTheDocument();
  });
});
