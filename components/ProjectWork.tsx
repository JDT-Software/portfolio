import type { Project } from "@/lib/types";

/** One project: what it is, and what Jacques did on it. */
export function ProjectWork({ project: { title, summary, points } }: { project: Project }) {
  return (
    <>
      <h3>{title}</h3>
      {summary && <p className="after">{summary}</p>}
      <ul className="points">
        {points.map(({ label, text }) => <li key={text}>{label && <strong>{label}: </strong>}{text}</li>)}
      </ul>
    </>
  );
}
