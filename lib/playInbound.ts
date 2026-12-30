import { gsap } from "gsap";
import { END, INBOUND_STEPS, LINES, START, SUPPLIERS, column, folders, grouping, inboundRipples, lines, list, lookup, seat } from "./inbound";
import { BELT, COMPONENTS, type ComponentId } from "./pipeline";
import { faceFlow } from "./playFlow";

const PAUSE = 1; // seconds at each station
const SLIDE = 0.9; // seconds from one station to the next
const HOVER = COMPONENTS.transform.height + 6; // where the lines are sorted, above the press
const ROOF = COMPONENTS.erp.height - 0.5;

/** Takes a list of suggested purchases from the SCP system to the ERP, over and over. onStep hears which step has been reached. */
export function playInbound(onStep: (step: number) => void) {
  const [, z] = COMPONENTS.scp.place;
  const x = (id: ComponentId) => (id === "scp" ? START : id === "erp" ? END : COMPONENTS[id].place[0]);
  const slot = (s: number) => END + (s - 1) * 1.7; // three folders side by side on the ERP's roof
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const delay = faceFlow(true, calm);
  gsap.set(list, { x: START, y: BELT, z, size: 0, faded: 0, squash: 0 });
  gsap.set(lines, { x: START, y: BELT, z, size: 0, loose: 0, big: 0, tag: 0 });
  gsap.set(folders, { x: x("dispatch"), y: BELT, z, size: 0, stamp: 0 });
  gsap.set(grouping, { grouped: 0 });
  gsap.set(lookup, { reach: 0, fetched: 0 });
  gsap.set(inboundRipples, { t: 1 });

  if (calm) {
    // No travel: the lines are grouped and priced above the transform stage.
    gsap.set(list, { x: x("transform"), size: 1 });
    lines.forEach((line, i) => {
      const { across, row } = column(i);
      gsap.set(line, { x: x("transform") + across * 2.4, y: HOVER + row * 1.8, size: 1, loose: 1, big: 1, tag: 1 });
    });
    onStep(-1);
    return gsap.timeline();
  }

  const timeline = gsap.timeline({ delay, repeat: -1, repeatDelay: 0.6 });
  const begin = (at: ComponentId) => timeline.call(onStep, [INBOUND_STEPS.findIndex((step) => step.at === at)]);
  const wait = (seconds = PAUSE) => timeline.to({}, { duration: seconds });
  const slideTo = (at: ComponentId) => {
    begin(at);
    timeline.to(list, { x: x(at), duration: SLIDE, ease: "power1.inOut" });
  };
  const ripple = (i: number, at: number, force: number, position?: string) => timeline
    .set(inboundRipples[i], { x: at, z, force }, position)
    .fromTo(inboundRipples[i], { t: 0 }, { t: 1, duration: 0.9, ease: "power1.out", immediateRender: false }, "<");

  begin("scp");
  timeline
    .to(list, { size: 1, duration: 0.3, ease: "back.out(2)" })
    .set(lines, { size: 1 }, "<");
  wait();

  slideTo("queue");
  wait();

  slideTo("log");
  ripple(0, x("log"), 0.8); // stamped into the log
  timeline
    .to(list, { squash: 0.4, duration: 0.1, ease: "power2.out" }, "<")
    .to(list, { squash: 0, duration: 0.7, ease: "elastic.out(1.2, 0.35)" }, "<0.1");
  wait(PAUSE - 0.3);

  slideTo("capture");
  timeline.to(list, { faded: 1, duration: SLIDE / 2, ease: "none" }, "<");
  wait();

  // The lines rise out of the list, and sort themselves by supplier.
  slideTo("transform");
  timeline.to(list, { faded: 0, duration: SLIDE / 2, ease: "none" }, "<0.45");
  lines.forEach((line, i) => {
    timeline
      .set(line, { x: x("transform") + ((i % 3) - 1) * 2.4, y: HOVER + Math.floor(i / 3) * 1.8, z }, i ? "<" : ">")
      .to(line, { loose: 1, big: 1, duration: 0.7, ease: "back.out(1.4)" }, i ? "<0.06" : "<");
  });
  wait(0.4);
  lines.forEach((line, i) => {
    const { across, row } = column(i);
    timeline
      .to(line, { x: x("transform") + across * 2.4, duration: 0.7, ease: "power2.inOut" }, i ? "<" : ">")
      .to(line, { y: HOVER + row * 1.8, duration: 0.7, ease: "power2.inOut" }, "<")
      .to(line, { z: z + (i % 2 ? 2 : -2), duration: 0.35, ease: "sine.inOut", yoyo: true, repeat: 1 }, "<"); // round each other
  });
  timeline.set(grouping, { grouped: 1 });
  wait(PAUSE / 2);

  // The database is asked, and every line gets its price tag.
  begin("database");
  timeline
    .to(lookup, { reach: 1, duration: 0.5, ease: "power2.inOut" })
    .to(lookup, { fetched: 1, duration: 1.2, ease: "none" })
    .to(lines, { tag: 1, duration: 0.4, ease: "back.out(3)", stagger: 0.1 }, "<0.7")
    .to(lookup, { reach: 0, duration: 0.3, ease: "power2.in" }, ">");
  wait();
  timeline.to(lines, { loose: 0, big: 0, duration: 0.5, ease: "power2.in", stagger: 0.04 });

  // One supplier at a time: first an empty folder, then the lines that go in it.
  slideTo("dispatch");
  wait(PAUSE / 2);
  const gate = END - 3.7; // the end of the belt, in front of the ERP
  SUPPLIERS.forEach((_, s) => {
    timeline
      .set(folders[s], { size: 1 })
      .to(folders[s], { x: gate, duration: 0.45, ease: "power1.in" })
      .to(folders[s], { x: slot(s), duration: 0.4, ease: "none" })
      .to(folders[s], { y: ROOF + 1.6, duration: 0.25, ease: "power2.out" }, "<")
      .to(folders[s], { y: ROOF, duration: 0.15, ease: "power2.in" }, "<0.25");
    LINES.forEach((supplier, i) => {
      if (supplier !== s) return;
      const { row } = column(i);
      timeline
        .set(lines[i], { x: () => seat(i).x, y: () => seat(i).y, z: () => seat(i).z, loose: 1 }, row ? "<0.2" : ">0.1")
        .to(lines[i], { x: gate, duration: 0.4, ease: "power1.in" }, ">")
        .to(lines[i], { x: slot(s), z: z - 0.9 + row * 0.9, duration: 0.4, ease: "none" }, ">")
        .to(lines[i], { y: ROOF + 2.4, duration: 0.25, ease: "power2.out" }, "<")
        .to(lines[i], { y: ROOF + 0.4, duration: 0.15, ease: "power2.in" }, "<0.25");
    });
  });
  timeline.to(list, { size: 0, duration: 0.3, ease: "power2.in" }, ">0.1");

  begin("erp");
  folders.forEach((folder, s) => {
    timeline.to(folder, { stamp: 1, duration: 0.25, ease: "power2.in" }, ">0.15");
    ripple(s, END, 0.5, "<0.2");
    timeline.to({}, { duration: 0.1 }, "<");
  });
  wait(PAUSE * 1.6);
  timeline.to([...lines, ...folders], { size: 0, duration: 0.3, ease: "power2.in" });
  return timeline;
}
