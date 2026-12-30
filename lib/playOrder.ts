import { gsap } from "gsap";
import { GATES, MAILBOX, ORDER_STEPS, STATIONS, gates, letter, order, orderRipples, orderSparks, pdf, saved, type StationId } from "./order";
import { BELT } from "./pipeline";

const PAUSE = 1; // seconds at a station
const SLIDE = 0.9; // seconds from one station to the next
const CHECK = 0.42; // seconds for each of the seven checks

/** Takes one order from the shop to the customer, over and over. onStep hears which step has been reached. */
export function playOrder(onStep: (step: number) => void) {
  const [startX, z] = STATIONS.shop.place;
  const x = (id: StationId) => STATIONS[id].place[0];
  const roof = STATIONS.database.height;
  const above = roof + 2.5; // where the three parts hang before they are saved
  const spread = (i: number) => x("database") + (i - 1) * 2.4;
  gsap.set([order, ...saved], { x: startX, y: BELT, z, size: 0, faded: 0, squash: 0 });
  gsap.set(letter, { x: x("database"), y: roof - 1, z, size: 0, spin: 0 });
  gsap.set(pdf, { x: x("customer"), y: STATIONS.customer.height - 2, z: -1.5, size: 0, spin: 0 });
  gsap.set(gates, { open: 0 });
  gsap.set([...orderRipples, ...orderSparks], { t: 1 });

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    // No travel: every check has passed, and the three parts are about to be saved together.
    gsap.set(gates, { open: 1 });
    saved.forEach((part, i) => gsap.set(part, { x: spread(i), y: above, size: 1 }));
    onStep(-1);
    return gsap.timeline();
  }

  const timeline = gsap.timeline({ repeat: -1, repeatDelay: 1 });
  const begin = (at: StationId) => timeline.call(onStep, [ORDER_STEPS.findIndex((step) => step.at === at)]);
  const wait = (seconds = PAUSE) => timeline.to({}, { duration: seconds });
  const effect = (i: number, at: { x: number; y: number; z: number }, force: number) => timeline
    .set(orderRipples[i], { x: at.x, z: at.z, force })
    .set(orderSparks[i], { ...at }, "<") // a copy, because GSAP writes to what it is given
    .fromTo(orderRipples[i], { t: 0 }, { t: 1, duration: 0.9, ease: "power1.out", immediateRender: false }, "<")
    .fromTo(orderSparks[i], { t: 0 }, { t: 1, duration: 1, ease: "power2.out", immediateRender: false }, "<");
  /** Squashed flat for a moment, then springs back. */
  const bounce = (position: string) => timeline
    .to(order, { squash: 0.45, duration: 0.1, ease: "power2.out" }, position)
    .to(order, { squash: 0, duration: 0.7, ease: "elastic.out(1.2, 0.35)" }, "<0.1");

  begin("shop");
  timeline.to(order, { size: 0.9, duration: 0.3, ease: "back.out(2)" });
  wait();

  begin("provider");
  timeline.to(order, { x: x("provider"), duration: SLIDE, ease: "power1.inOut" });
  bounce(">0.2"); // paid
  timeline.to(order, { size: 1.05, duration: 0.4, ease: "back.out(3)" }, "<");
  wait(PAUSE / 2);

  // Each barrier lifts just before the order reaches it, and drops behind it.
  begin("api");
  timeline.to(order, { x: GATES[0] - 1.7, duration: 0.4, ease: "power1.out" });
  GATES.forEach((gate, i) => {
    timeline
      .to(gates[i], { open: 1, duration: CHECK * 0.5, ease: "back.out(2)" })
      .to(order, { x: gate + (i < GATES.length - 1 ? 0.3 : 1.2), duration: CHECK * 0.6, ease: "power1.inOut" }, "<0.12");
  });
  wait(PAUSE / 2);

  // Up over the database, where it opens into three parts that all drop in at once.
  begin("database");
  timeline
    .to(order, { x: x("database"), duration: 0.6, ease: "none" })
    .to(order, { y: above, duration: 0.45, ease: "power2.out" }, "<")
    .set(order, { size: 0 })
    .set(saved, { x: x("database"), y: above, size: 1 }, "<")
    .to(saved, { x: spread, duration: 0.5, ease: "back.out(1.8)" });
  wait();
  timeline
    .to(saved, { x: (i: number) => x("database") + (i - 1) * 0.4, y: roof - 2.5, duration: 0.45, ease: "power2.in" })
    .set(saved, { size: 0 })
    .to(gates, { open: 0, duration: 0.3, stagger: 0.05, ease: "power2.in" }, "<");
  effect(0, { x: x("database"), y: roof, z }, 1.5);
  wait(PAUSE / 2);

  // The receipt flies to the mailbox, and the PDF pops out of the roof.
  begin("customer");
  timeline
    .to(letter, { size: 1, duration: 0.3, ease: "back.out(2)" })
    .to(letter, { x: MAILBOX.x, z: MAILBOX.z, spin: 1, duration: 1.3, ease: "power1.inOut" }, "<")
    .to(letter, { y: 12, duration: 0.65, ease: "power2.out" }, "<")
    .to(letter, { y: MAILBOX.y, duration: 0.65, ease: "power2.in" }, "<0.65")
    .to(letter, { size: 0, duration: 0.15, ease: "none" });
  effect(1, MAILBOX, 1);
  timeline
    .to(pdf, { size: 1, y: STATIONS.customer.height + 1, duration: 0.6, ease: "back.out(2)" }, "<0.4")
    .to(pdf, { spin: 1, duration: 0.9, ease: "power2.out" }, "<");
  effect(2, { x: x("customer"), y: STATIONS.customer.height + 2, z: -1.5 }, 0);
  wait(PAUSE * 1.5);
  timeline.to(pdf, { size: 0, duration: 0.3, ease: "back.in(2)" });
  return timeline;
}
