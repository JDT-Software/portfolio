"use client";

import { useRef, useState, type CSSProperties } from "react";
import { gsap } from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { SECTIONS } from "@/lib/data";
import { currentAt, measureStops, restAt } from "@/lib/stops";

gsap.registerPlugin(useGSAP, ScrollTrigger, ScrollToPlugin);

/**
 * The section names on the right: passed ones wait at the top, coming ones at
 * the bottom. It also settles the page on a section when scrolling stops between two.
 */
export function SectionNav() {
  const root = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState(0);

  useGSAP(() => {
    const sections = gsap.utils.toArray<HTMLElement>(document.querySelectorAll("[data-shape]"));
    if (!sections.length) return;
    const media = gsap.matchMedia();
    media.add({ calm: "(prefers-reduced-motion: reduce)", lively: "(prefers-reduced-motion: no-preference)", phone: "(max-width: 860px)" }, (context) => {
      const calm = Boolean(context.conditions?.calm);
      const phone = Boolean(context.conditions?.phone);
      const show = () => setCurrent(currentAt(window.scrollY, measureStops(sections)));
      ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: show,
        onRefresh: show,
        // Never move the page by itself for people who asked for less motion, nor under a thumb.
        snap: calm || phone ? undefined : {
          snapTo: (progress, self) => {
            const end = self?.end || 1;
            return restAt(progress * end, measureStops(sections), self?.direction ?? 1) / end;
          },
          inertia: false,
          delay: 0.18,
          duration: { min: 0.35, max: 1 },
          ease: "power2.inOut",
        },
      });

      // Every link to a section glides to the same place that scrolling settles on.
      const follow = (event: MouseEvent) => {
        const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#"]:not(.skip)') : null;
        if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const target = document.getElementById(link.hash.slice(1));
        const index = target?.id === "content" ? 0 : sections.findIndex((section) => section.contains(target));
        if (index < 0) return;
        event.preventDefault();
        history.pushState(null, "", link.hash);
        const section = sections[index];
        section.tabIndex = -1;
        section.focus({ preventScroll: true });
        gsap.to(window, { scrollTo: { y: measureStops(sections)[index].from, autoKill: true }, duration: calm ? 0 : 1.1, ease: "power2.inOut", overwrite: true });
      };
      document.addEventListener("click", follow);
      return () => document.removeEventListener("click", follow);
    });
    return () => media.revert();
  }, { scope: root });

  return (
    <nav className="sections" aria-label="Sections" ref={root} style={{ "--count": SECTIONS.length } as CSSProperties}>
      <ol>
        {SECTIONS.map(({ id, name }, i) => (
          <li key={id} data-passed={i <= current || undefined} style={{ "--i": i } as CSSProperties}>
            <a href={`#${id}`} aria-current={i === current ? "true" : undefined}>{name}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
