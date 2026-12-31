/**
 * Where the page may come to rest, in pixels of scroll. A section that fits the
 * screen has one place; a long one can be read anywhere between its two.
 */
export interface Stop {
  from: number;
  to: number;
}

const NUDGE = 0.12; // less than this much of the way to a neighbour goes back again

/** Where to settle after scrolling stops at y. Direction is 1 for down, -1 for up. */
export function restAt(y: number, stops: Stop[], direction: number): number {
  const next = stops.findIndex(({ from }) => from > y);
  if (next < 1 || y <= stops[next - 1].to) return y;
  const above = stops[next - 1].to;
  const below = stops[next].from;
  const way = (y - above) / (below - above);
  return way > (direction < 0 ? 1 - NUDGE : NUDGE) ? below : above;
}

/** The section on screen: the last one that is nearer than the one before it. */
export function currentAt(y: number, stops: Stop[]): number {
  return stops.reduce((current, { from }, i) => (i > 0 && y >= (stops[i - 1].to + from) / 2 ? i : current), 0);
}

/** Measures the resting places of the page as it is laid out now. */
export function measureStops(sections: HTMLElement[]): Stop[] {
  const screen = window.innerHeight;
  const end = document.documentElement.scrollHeight - screen;
  const narrow = window.innerWidth <= 860; // the same width as in globals.css
  let last = 0;
  return sections.map((section, i) => {
    const words = (section.firstElementChild ?? section).getBoundingClientRect();
    const top = words.top + window.scrollY;
    // Phones keep the shape above the words, in the section's top padding. Wider screens centre words that fit.
    const margin = narrow ? parseFloat(getComputedStyle(section).paddingTop) / screen : Math.max(0.12, (1 - words.height / screen) / 2);
    const place = (y: number) => Math.round(Math.min(end, Math.max(last, y)));
    const from = i === 0 ? 0 : place(top - margin * screen);
    last = from;
    last = place(top + words.height - (1 - (narrow ? 0.06 : 0.12)) * screen);
    return { from, to: last };
  });
}
