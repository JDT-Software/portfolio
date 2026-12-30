import { Fill } from "@/components/Fill";
import type { Project } from "@/lib/types";

/** One project as a short story: the problem, what Jacques did, and what came of it. */
export function ProjectWork({ project: { title, summary, problem, points, result } }: { project: Project }) {
  return (
    <>
      <h3>{title}</h3>
      {summary && <p className="after">{summary}</p>}
      <h4>The problem</h4>
      <p><Fill value={problem} /></p>
      <h4>What I did</h4>
      <ul className="points">
        {points.map(({ label, text }) => <li key={text}>{label && <strong>{label}: </strong>}{text}</li>)}
      </ul>
      {result && <><h4>The result</h4><p><Fill value={result} /></p></>}
    </>
  );
}
