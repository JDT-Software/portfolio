"use client";

import { useEffect, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Flow } from "@/components/Flow";
import { PIPELINE } from "@/lib/data";
import { INBOUND_STEPS } from "@/lib/inbound";
import { COMPONENTS, STEPS, type Step } from "@/lib/pipeline";
import { playFlow } from "@/lib/playFlow";
import { playInbound } from "@/lib/playInbound";

const named = (steps: Step[]) => steps.map(({ at, text }) => ({ name: COMPONENTS[at].name, text }));
const FLOWS = {
  normal: { steps: named(STEPS), play: playFlow, lead: PIPELINE.normal },
  inverse: { steps: named(INBOUND_STEPS), play: playInbound, lead: PIPELINE.inverse },
};

/** The event pipeline in words, with a button that turns the flow round. */
export function Pipeline() {
  const [shown, setShown] = useState<keyof typeof FLOWS>("normal");
  const { steps, play, lead } = FLOWS[shown];
  useEffect(() => { ScrollTrigger.refresh(); }, [shown]); // the two flows differ in height

  return (
    <>
      <p className="lead" aria-live="polite">{lead} {PIPELINE.note}</p>
      <button type="button" className="btn flow__switch" onClick={() => setShown(shown === "normal" ? "inverse" : "normal")}>
        {shown === "normal" ? "Show inverse flow" : "Show normal flow"}
      </button>
      <Flow key={shown} steps={steps} play={play} />
    </>
  );
}
