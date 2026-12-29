import { Fill } from "@/components/Fill";
import type { Copy } from "@/lib/types";

/** Short labelled parts of a story. */
export function Moments({ moments }: { moments: { label: string; text: Copy }[] }) {
  return (
    <dl className="points">
      {moments.map(({ label, text }) => <div key={label}><dt>{label}</dt><dd><Fill value={text} /></dd></div>)}
    </dl>
  );
}
