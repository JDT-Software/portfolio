import { StubNote } from "@/components/Fill";
import { CONTACT } from "@/lib/data";
import type { Contact } from "@/lib/types";

type Extra = "cv" | "github" | "linkedin";
const LABELS: Record<Extra, string> = { cv: "Download CV", github: "Open GitHub", linkedin: "Open LinkedIn" };

export function ContactLinks({ contact = CONTACT, show }: { contact?: Contact; show: Extra[] }) {
  return (
    <ul className="row">
      <li><a className="btn" href={`mailto:${contact.email}`}>Email Jacques</a></li>
      {show.map((key) => {
        const href = contact[key];
        return <li key={key}>{href ? <a href={href}>{LABELS[key]}</a> : <StubNote>CV</StubNote>}</li>;
      })}
    </ul>
  );
}
