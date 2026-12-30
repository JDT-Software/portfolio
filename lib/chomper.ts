import { gsap } from "gsap";

/** The little dot-eater in the intro, as plain numbers in grid cells. lib/scene.ts draws it. */
export const CHOMPER = { x: -6, radius: 9 };
export const DOTS = 4;
const GAP = 6; // cells between dots
const BITES = 1.5; // a second
const WIDE = 0.8; // radians from the middle of the mouth to a lip

/** What the scene shows right now. facing: 0 right, 1 up. fold: 0 whole, 1 folded away. burst: 0 to 1 as it pops. */
export const chomper = { facing: 0, fold: 0, burst: 1, size: 1, dots: 1 };

/** How far the mouth is open, and how far each dot is from the middle of the chomper. */
export function chompAt(time: number) {
  const phase = (time * BITES) % 1;
  const { facing, fold } = chomper;
  const bite = WIDE * Math.sin(phase * Math.PI) * (1 - facing);
  return {
    mouth: bite + (Math.PI + 0.3 - bite) * fold,
    dots: Array.from({ length: DOTS }, (_, i) => ({ x: 10 + (i - phase) * GAP, size: i === DOTS - 1 ? phase : 1 })),
  };
}

/** How much of a block is left, 0 to 1, given its place around the middle. */
export function leftOf(x: number, y: number, mouth: number) {
  const from = chomper.facing * (Math.PI / 2);
  const angle = Math.abs(Math.atan2(Math.sin(Math.atan2(y, x) - from), Math.cos(Math.atan2(y, x) - from)));
  return mouth <= 0 ? 1 : Math.min(1, Math.max(0, (angle - mouth) / 0.12));
}

let show: gsap.core.Timeline | undefined;

/** Folds it away, as in the arcade, and brings it back a moment later. */
export function catchChomper() {
  if (show?.isActive()) return show;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  show = gsap.timeline();
  if (calm) return show.set(chomper, { size: 0, dots: 0 }).set(chomper, { size: 1, dots: 1 }, 2);
  return show
    .to(chomper, { dots: 0, duration: 0.2 })
    .to(chomper, { facing: 1, duration: 0.3, ease: "power2.inOut" }, "<")
    .to(chomper, { fold: 1, duration: 1.2, ease: "none" }, ">0.15")
    .fromTo(chomper, { burst: 0 }, { burst: 1, duration: 0.6, ease: "power2.out", immediateRender: false }, ">-0.1")
    .set(chomper, { size: 0, fold: 0, facing: 0 }, ">")
    .to(chomper, { size: 1, duration: 0.5, ease: "back.out(2)" }, ">1.8")
    .to(chomper, { dots: 1, duration: 0.3 });
}
