# Portfolio: project status

_Updated 2026-12-30._

One page with a 3D scene behind it. 1,500 blocks rebuild into a new shape for each section as you scroll.

| File | What it does |
|---|---|
| `app/page.tsx` | The words, one section per shape |
| `lib/data.ts` | The words and facts for every section |
| `lib/formations.ts` | The shapes, as plain data |
| `lib/chomper.ts`, `components/Chomper.tsx` | The dot-eater in the intro, and the button that catches it |
| `lib/sorter.ts` | The packhouse line: what each fruit does from hopper to truck |
| `lib/pipeline.ts` | The event pipeline: components, steps and terms for webhook-driven ingestion, matched to the real system |
| `lib/playFlow.ts` | Moves one event through that flow, on a loop |
| `lib/inbound.ts`, `lib/playInbound.ts` | The inverse flow, from the SCP system to the ERP |
| `lib/order.ts`, `lib/playOrder.ts` | The same for buying a download, matched to the real shop but with no vendor named |
| `lib/robot.ts` | The robot arm at the end, which stamps an envelope, posts it and waves: its parts and its moves |
| `components/Flow.tsx` | The steps of a flow, in words; used by `Pipeline.tsx` and `PaidOrder.tsx` |
| `components/SectionNav.tsx` | The section names on the right; settles the page on a section (places from `lib/stops.ts`) |
| `lib/scene.ts` | Three.js draws the blocks; GSAP ties them to the scroll |

| Still to do | Needs |
|---|---|
| The job section and "Event-driven integration middleware" | Webwiser's permission. No client is named, but both describe real work done there |
| Going live | A domain and hosting; then `deploy/`, a deploy job and share previews |

Run `npm run dev` to preview, and `npm test` before every change is finished.
