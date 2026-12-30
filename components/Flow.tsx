"use client";

import { useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface Props {
  steps: { name: string; text: string }[];
  /** Starts the 3D animation. It is told what to call when it reaches a step. */
  play: (onStep: (step: number) => void) => gsap.core.Timeline;
}

/** The steps of a flow, in words, with the current one marked. It reads in full without the 3D scene. */
export function Flow({ steps, play }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(-1);
  const [active, setActive] = useState(false);

  useGSAP(() => {
    // The flow starts when the section arrives, and waits while it is out of sight.
    let run: gsap.core.Timeline | undefined;
    ScrollTrigger.create({
      trigger: root.current?.closest("section") ?? root.current,
      start: "top 30%",
      end: "bottom 40%",
      onToggle: ({ isActive }) => {
        setActive(isActive);
        if (!isActive) run?.pause();
        else if (run) run.play();
        else run = play(setStep);
      },
    });
    return () => { run?.kill(); };
  }, { scope: root });

  return (
    <div ref={root}>
      {/* On phones the steps are below the fold, so the current one also shows above the scene. */}
      {active && steps[step] && <p className="flow__now" aria-hidden="true"><strong>{steps[step].name}:</strong> {steps[step].text}</p>}
      <ol className="flow__steps" aria-label="Steps">
        {steps.map(({ name, text }, i) => (
          <li key={name} aria-current={i === step ? "step" : undefined}><strong>{name}:</strong> {text}</li>
        ))}
      </ol>
    </div>
  );
}
