# Portfolio: project status

_Updated 2026-12-29._

One page with a 3D scene behind it. 1,500 blocks rebuild into a new shape for each section as you scroll.

| File | What it does |
|---|---|
| `app/page.tsx` | The words, one section per shape |
| `lib/data.ts` | The words and facts for every section |
| `lib/formations.ts` | The shapes, as plain data |
| `lib/sorter.ts` | The packhouse line: lanes, fruit sizes and the route |
| `lib/pipeline.ts` | The event pipeline: components, routes and wording, matched to the real system |
| `components/Pipeline.tsx` | Its buttons and steps; moves the events |
| `components/SectionNav.tsx` | The section names on the right; settles the page on a section (places from `lib/stops.ts`) |
| `lib/scene.ts` | Three.js draws the blocks; GSAP ties them to the scroll |

| Still to do | Needs |
|---|---|
| The dashed "To add" boxes on the page | Jacques's own words and photo. Each is a `{ stub: "…" }` in `lib/data.ts`; replace it with the real thing |
| The job section and "Event-driven integration" | Webwiser's permission. No client is named, but both describe real work done there |
| Going live | Every "To add" box filled or removed first. Then a domain and hosting; then `deploy/`, a deploy job and share previews |

Run `npm run dev` to preview, and `npm test` before every change is finished.
