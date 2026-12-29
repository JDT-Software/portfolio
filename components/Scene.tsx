"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { STATIONS } from "@/lib/pipeline";

const LABELS = { shop: "Shop", api: "API", database: "Database", email: "Email" };

/** The 3D backdrop. Decoration only: everything it shows is also said in the page text. */
export function Scene() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let unmounted = false;
    gsap.registerPlugin(ScrollTrigger);

    // Three.js is large, so it loads after the text is already readable. If it
    // fails, or the browser has no WebGL, the page simply stays without it.
    import("@/lib/scene")
      .then(({ startScene }) => {
        if (!unmounted && root.current) stop = startScene(root.current);
      })
      .catch((error) => console.warn("The 3D scene could not start.", error));

    return () => {
      unmounted = true;
      stop?.();
    };
  }, []);

  return (
    <div className="scene" ref={root} aria-hidden="true">
      {Object.entries(LABELS).map(([key, text]) => <span key={key} className="scene__label" data-label={key}>{text}</span>)}
      {Object.entries(STATIONS).map(([key, { plain, term }]) => (
        <span key={key} className="scene__label scene__label--station" data-label={key}><span className="plain">{plain}</span><span className="term">{term}</span></span>
      ))}
    </div>
  );
}
