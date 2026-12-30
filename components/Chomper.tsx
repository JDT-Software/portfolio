"use client";

import { catchChomper } from "@/lib/chomper";

/** A see-through button over the dot-eater in the 3D scene. lib/scene.ts keeps it in place, and shows it only when there is something to catch. */
export function Chomper() {
  return <button type="button" className="chomper" data-chomper aria-label="Catch the dot-eater" onClick={() => { catchChomper(); }} />;
}
