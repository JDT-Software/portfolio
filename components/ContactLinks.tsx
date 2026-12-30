import { CONTACT } from "@/lib/data";
import type { Contact } from "@/lib/types";

type Extra = "github" | "linkedin";
const LABELS: Record<Extra, string> = { github: "Open GitHub", linkedin: "Open LinkedIn" };

export function ContactLinks({ contact = CONTACT, show }: { contact?: Contact; show: Extra[] }) {
  return (
    <ul className="row">
      <li><a className="btn" href={`mailto:${contact.email}`}>Email Jacques</a></li>
      {show.map((key) => <li key={key}><a href={contact[key]}>{LABELS[key]}</a></li>)}
    </ul>
  );
}
