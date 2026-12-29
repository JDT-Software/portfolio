# Portfolio site design

> **Replaced on 2026-12-29.** Jacques chose a simple one-page site with a 3D scene instead of separate project pages. See `PROJECT.md`. The palette, audience and content rules below still hold.

Status: approved by Jacques, 2026-12-29

## Intent

A portfolio for Jacques du Toit, a C# and .NET backend developer. The reader is a hiring manager. Success is an invitation to an interview.

## Goals

- Within a few seconds, a hiring manager knows what Jacques does and how to get in touch.
- Each project shows evidence: the problem, how the system fits together, the decisions made and why.
- Every claim is something Jacques can explain in an interview.

## Non-goals (first version)

- 3D diagrams. They are added after the site is live. Light GSAP motion is in: diagram layers appear in order, and nothing moves under reduced motion.
- Blog, contact form, CMS, analytics, dark mode switch.

## Anti-goals

- Looking AI-made: slogan headline, one highlighted word, giant capitals, pill tags, stats band, a new pastel behind every block.
- Confidential details about work projects, or claims that cannot be backed up.

## Pages

- `/` home: introduction, projects, background, contact.
- `/work/tuiswys`: full case study.
- `/work/planning-integration` and `/work/shopify-events`: shorter case studies with a still, labelled diagram. No client, vendor or volume details.

Home page order: introduction with contact actions, Tuiswys (largest), the two work projects, background (starts at Webwiser, March 2026), contact.

Case study order: the problem, how it fits together (diagram), decisions and why, result, link to the next project.

## Look and copy

- Palette (chosen by Jacques): black `#000000`, prussian blue `#14213d`, orange `#fca311`, alabaster grey `#e5e5e5`, white `#ffffff`.
- White is the page, prussian blue the header and footer, alabaster grey the Tuiswys section. Black for body text, prussian blue for headings.
- Orange marks actions only: filled buttons (with black text) and link underlines. Never orange text on white or grey, where contrast is 2.0:1 or less.
- Diagrams use the same palette. Types of system are told apart by labels and fill or outline, not by extra colours.
- One typeface, sentence case, square-ish corners, technologies listed as plain text.
- Buttons and action links start with a verb: "Email Jacques", "Download CV", "View Tuiswys".

## Approaches

1. **Next.js static export, structured like `tuiswys-typescript-frontend` (chosen).** Same folders, conventions and tooling; Jacques asked for this structure and already knows it.
2. Plain HTML and CSS. Lighter, but drops the requested structure and shared components.
3. Publishing the Claude Design template. Fastest, but it is the look being replaced.

## Structure

Next.js, TypeScript, Vitest, ESLint, `@/` imports, tests beside the files they test. Top-level folders: `app/`, `components/`, `hooks/`, `lib/`, `public/`, `design/`, `deploy/`, `test/`, `.github/`. Project content lives in `lib/data.ts`; styles and colour tokens in `app/globals.css`. `context/` is added only when something needs it. No shop code is copied.

## Quality bar

Works at 375px and 1280px, by keyboard, and to WCAG 2.1 AA contrast. Each page has its own title, description and share preview.

## Needed from Jacques

- A CV as PDF. Until it exists, the "Download CV" link is left out.
- The facts for each case study, gathered by question, one project at a time.
- Webwiser's permission before the two work projects are published.

## Left to the builder

Exact typeface, spacing, component boundaries and hosting. Hosting is confirmed with Jacques before any deploy.
