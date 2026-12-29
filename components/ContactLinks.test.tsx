import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ContactLinks } from "./ContactLinks";

const contact = { email: "me@example.com", github: "https://github.com/me", linkedin: "https://linkedin.com/in/me", cv: null };

describe("ContactLinks", () => {
  it("always offers email", () => {
    render(<ContactLinks contact={contact} show={[]} />);
    expect(screen.getByRole("link", { name: "Email Jacques" })).toHaveAttribute("href", "mailto:me@example.com");
  });

  it("marks the CV as still to come until there is one", () => {
    render(<ContactLinks contact={contact} show={["cv", "github"]} />);
    expect(screen.queryByRole("link", { name: "Download CV" })).not.toBeInTheDocument();
    expect(screen.getByText("CV")).toHaveTextContent("To add: CV");
    expect(screen.getByRole("link", { name: "Open GitHub" })).toHaveAttribute("href", contact.github);
  });

  it("links to the CV once there is one", () => {
    render(<ContactLinks contact={{ ...contact, cv: "/cv.pdf" }} show={["cv"]} />);
    expect(screen.getByRole("link", { name: "Download CV" })).toHaveAttribute("href", "/cv.pdf");
  });
});
