# Portfolio: project status

_Updated 2026-12-29._

One page with a 3D scene behind it. 1,500 blocks rebuild into a new shape for each section as you scroll.

| File | What it does |
|---|---|
| `app/page.tsx` | The words, one section per shape |
| `lib/data.ts` | Contact details, Tuiswys and job facts |
| `lib/formations.ts` | The shapes, as plain data |
| `lib/pipeline.ts` | The sorting line: stations, routes and wording, matched to the real system |
| `components/Pipeline.tsx` | Its buttons and steps; moves the parcels |
| `lib/scene.ts` | Three.js draws the blocks; GSAP ties them to the scroll |

| Still to do | Needs |
|---|---|
| "Download CV" link | A PDF in `public/`, then set `CONTACT.cv` |
| "Follow the parcel" section | Webwiser's permission before the site goes live. It is anonymous, but it models work done there |
| Going live | A domain and hosting; then `deploy/`, a deploy job and share previews |

Run `npm run dev` to preview, and `npm test` before every change is finished.
