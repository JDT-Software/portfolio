"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { SCENARIOS, STATIONS, parcels, restingPlace, type Scenario, type ScenarioId } from "@/lib/pipeline";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const HOLD = 1.5; // seconds to read a step before the parcels move on

/** One pass through a scenario. onStep hears which step has been reached. */
function journey({ parcels: count, steps }: Scenario, onStep: (step: number) => void) {
  const moving = parcels.slice(0, count);
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  gsap.set(parcels, { size: 0, failed: 0 });

  if (still) {
    // No travel: the parcels are simply at the end of the route.
    const last = steps[steps.length - 1];
    const left = Math.min(count, ...steps.slice(1).map((s) => s.keep ?? count));
    moving.slice(0, left).forEach((p, i) => gsap.set(p, { ...restingPlace(last.at, i, left), size: 1 }));
    onStep(-1);
    return gsap.timeline();
  }

  const timeline = gsap.timeline();
  let here = count;
  steps.forEach((step, s) => {
    const arriving = s === 0 || step.at !== steps[s - 1].at;
    const shown = here === 0 ? count : here; // a lost parcel comes back when it is found
    timeline.addLabel(`step${s}`).call(onStep, [s], `step${s}`);
    moving.slice(0, shown).forEach((p, i) => {
      const rest = restingPlace(step.at, i, shown);
      const wait = i * 0.18;
      const start = `step${s}+=${wait}`;
      if (s === 0) {
        timeline.set(p, rest, start).to(p, { size: 1, duration: 0.4, ease: "back.out(2)" }, start);
      } else if (arriving) {
        timeline
          .to(p, { x: rest.x, z: rest.z, duration: 1, ease: "power1.inOut" }, start)
          .to(p, { y: Math.max(rest.y, 6) + 4, duration: 0.5, ease: "power2.out" }, start)
          .to(p, { y: rest.y, duration: 0.5, ease: "power2.in" }, `step${s}+=${wait + 0.5}`);
      } else {
        timeline.to(p, { size: 1, duration: 0.4, ease: "back.out(2)" }, start);
      }
      timeline.to(p, { failed: step.failed ? 1 : 0, duration: 0.25 }, arriving && s > 0 ? ">" : start);
    });
    here = step.keep ?? shown;
    if (here < shown) timeline.to(moving.slice(here, shown), { size: 0, duration: 0.5, ease: "power2.in" }, ">0.3");
    timeline.to({}, { duration: HOLD });
  });
  return timeline;
}

/** Station names inside a sentence switch along with the labels. */
const inTerms = (text: string) =>
  Object.values(STATIONS).reduce((all, { plain, term }) => all.replace(plain, term.toLowerCase()), text);

/** The words and controls for the sorting line. It reads in full without the 3D scene. */
export function Pipeline() {
  const root = useRef<HTMLDivElement>(null);
  const run = useRef<gsap.core.Timeline | null>(null);
  const [scenario, setScenario] = useState<ScenarioId>("order");
  const [step, setStep] = useState(-1);
  const [active, setActive] = useState(false);
  const [terms, setTerms] = useState(false);

  useGSAP(() => {
    // The first order sends itself when the section arrives, and everything
    // waits while the section is out of sight.
    ScrollTrigger.create({
      trigger: root.current?.closest("section") ?? root.current,
      start: "top 30%",
      end: "bottom 40%",
      onToggle: ({ isActive }) => {
        setActive(isActive);
        if (!isActive) run.current?.pause();
        else if (run.current) run.current.play();
        else run.current = journey(SCENARIOS.order, setStep);
      },
    });
    return () => { run.current?.kill(); run.current = null; };
  }, { scope: root });

  function send(id: ScenarioId) {
    run.current?.kill();
    setScenario(id);
    run.current = journey(SCENARIOS[id], setStep);
  }

  // The labels in the 3D scene follow the same switch, through CSS.
  useEffect(() => {
    document.documentElement.toggleAttribute("data-terms", terms);
    return () => document.documentElement.removeAttribute("data-terms");
  }, [terms]);

  const steps: Scenario["steps"] = SCENARIOS[scenario].steps;
  return (
    <div className="pipeline" ref={root}>
      {/* On phones the steps are below the fold, so the current one also shows above the scene. */}
      {active && step >= 0 && steps[step] && (
        <p className="pipeline__now" aria-hidden="true">
          <strong>{terms ? STATIONS[steps[step].at].term : STATIONS[steps[step].at].plain}:</strong>{" "}
          {terms ? inTerms(steps[step].text) : steps[step].text}
        </p>
      )}
      <div className="pipeline__controls" role="group" aria-label="Choose what happens">
        {(Object.keys(SCENARIOS) as ScenarioId[]).map((id) => (
          <button key={id} type="button" className="chip" aria-pressed={id === scenario} onClick={() => send(id)}>{SCENARIOS[id].label}</button>
        ))}
      </div>
      <ol className="pipeline__steps" aria-label="Steps">
        {steps.map(({ at, text, failed }, i) => (
          <li key={`${scenario}${i}`} data-failed={failed || undefined} aria-current={i === step ? "step" : undefined}>
            <strong>{terms ? STATIONS[at].term : STATIONS[at].plain}:</strong>{" "}
            {terms ? inTerms(text) : text}
          </li>
        ))}
      </ol>
      <button type="button" className="link-button" aria-pressed={terms} onClick={() => setTerms(!terms)}>Show real terms</button>
    </div>
  );
}
