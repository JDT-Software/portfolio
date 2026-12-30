import { gsap } from "gsap";
import { BELT, COMPONENTS, STEPS, callback, event, record, ripples, sparks, view, type ComponentId } from "./pipeline";

const PAUSE = 1; // seconds at each station
const SLIDE = 0.9; // seconds from one station to the next
const [SMALL, FULL] = [0.75, 1.2]; // a webhook, and an event with its full record

/** Turns the line round for a flow, if it faces the other way. Gives back how many seconds that takes. */
export function faceFlow(inverse: boolean, calm: boolean) {
  const target = inverse ? 1 : 0;
  const duration = calm ? 0 : Math.abs(target - view.swap) * 1.3;
  view.inverse = inverse;
  gsap.to(view, { swap: target, duration, ease: "power2.inOut", overwrite: true });
  return duration;
}

/** Moves one event through the normal flow, over and over. onStep hears which step has been reached. */
export function playFlow(onStep: (step: number) => void) {
  const [startX, z] = COMPONENTS.erp.place;
  const [captureX] = COMPONENTS.capture.place;
  const [baseX, baseZ] = COMPONENTS.database.place;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const delay = faceFlow(false, calm);
  gsap.set([event, record], { x: startX, y: BELT, z, size: 0, faded: 0, squash: 0 });
  gsap.set([...ripples, ...sparks], { t: 1 });
  gsap.set(callback, { reach: 0, fetched: 0 });

  if (calm) {
    // No travel: the event is in data capture, and its record is on the way to the database.
    gsap.set(event, { x: captureX, size: FULL });
    gsap.set(record, { x: captureX, z: baseZ - 4, size: 1 });
    onStep(-1);
    return gsap.timeline();
  }

  const timeline = gsap.timeline({ delay, repeat: -1, repeatDelay: 1 });
  const begin = (at: ComponentId) => timeline.call(onStep, [STEPS.findIndex((step) => step.at === at)]);
  const ripple = (i: number, x: number, atZ: number, force: number) => timeline
    .set(ripples[i], { x, z: atZ, force })
    .fromTo(ripples[i], { t: 0 }, { t: 1, duration: 0.9, ease: "power1.out", immediateRender: false }, "<");
  const burst = (i: number, x: number, y: number, atZ: number) => timeline
    .set(sparks[i], { x, y, z: atZ }, "<")
    .fromTo(sparks[i], { t: 0 }, { t: 1, duration: 1, ease: "power2.out", immediateRender: false }, "<");
  const slideTo = (at: ComponentId) => {
    begin(at);
    timeline.to(event, { x: COMPONENTS[at].place[0], duration: SLIDE, ease: "power1.inOut" });
  };
  const wait = (seconds = PAUSE) => timeline.to({}, { duration: seconds });

  begin("erp");
  timeline.to(event, { size: SMALL, duration: 0.3, ease: "back.out(2)" });
  wait();

  slideTo("queue");
  wait();

  slideTo("log");
  ripple(0, COMPONENTS.log.place[0], z, 0.8); // stamped into the log
  timeline
    .to(event, { squash: 0.4, duration: 0.1, ease: "power2.out" }, "<")
    .to(event, { squash: 0, duration: 0.7, ease: "elastic.out(1.2, 0.35)" }, "<0.1");
  wait(PAUSE - 0.3);

  slideTo("capture");
  timeline
    .to(callback, { reach: 1, duration: 0.6, ease: "power2.inOut" })
    .to(callback, { fetched: 1, duration: 1.2, ease: "none" })
    .to(event, { size: FULL, duration: 0.6, ease: "back.out(2.5)" }, "<0.7")
    .to(callback, { reach: 0, duration: 0.3, ease: "power2.in" }, ">");
  wait(PAUSE / 2);

  begin("database");
  timeline
    .set(record, { x: captureX, z, size: 1 })
    .to(record, { z: baseZ, duration: SLIDE, ease: "power1.inOut" })
    .to(record, { x: baseX, duration: 0.5, ease: "none" })
    .to(record, { y: COMPONENTS.database.height + 2, duration: 0.25, ease: "power2.out" }, "<")
    .to(record, { y: COMPONENTS.database.height - 2, duration: 0.3, ease: "power2.in" }, ">")
    .set(record, { size: 0 });
  ripple(1, baseX, baseZ, 1.4);
  burst(0, baseX, COMPONENTS.database.height, baseZ);
  wait(PAUSE / 2);

  slideTo("transform");
  timeline.to(event, { faded: 1, duration: SLIDE / 2, ease: "none" }, "<");
  wait();

  slideTo("dispatch");
  wait();
  timeline.to(event, { size: 0, duration: 0.4, ease: "power2.in" });
  return timeline;
}
