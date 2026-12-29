# Portfolio Site Implementation Plan

> **Replaced on 2026-12-29.** Jacques chose a simple one-page site with a 3D scene instead of separate project pages. See `PROJECT.md`. The palette, audience and content rules below still hold.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A static portfolio site that gets Jacques du Toit invited to interviews: a home page, a Tuiswys case study, and two work case studies that stay hidden until cleared.

**Architecture:** Next.js App Router with static export. All project content and contact details live in `lib/data.ts`; pages only render it. A `published` flag on each project controls both its home page entry and whether its page is generated.

**Tech Stack:** Next.js 16, React 19, TypeScript, Vitest with Testing Library, ESLint. GSAP with `@gsap/react` for motion. No icon or CSS library.

**Spec:** `docs/superpowers/specs/2026-12-29-portfolio-design.md`

## Global Constraints

- Structure and tooling mirror `../tuiswys-typescript-frontend`; no shop code is copied. Tests sit beside the file they test. Imports use `@/`.
- Palette, as CSS custom properties in `app/globals.css` only: `--black: #000000`, `--prussian-blue: #14213d`, `--orange: #fca311`, `--alabaster-grey: #e5e5e5`, `--white: #ffffff`.
- Orange marks actions only: filled buttons with black text, and link underlines. Never orange text.
- One typeface: Schibsted Grotesk through `next/font/google`, set once on `body`.
- Always apply the `vectorlab-ux-skills:verbs` skill to labels and the `gsap-core` skill to motion (Jacques's rule).
- Motion is GSAP only, uses transforms and `autoAlpha`, and runs inside `gsap.matchMedia()` so `prefers-reduced-motion` gets none. Content is readable before and without JavaScript.
- No commits until Jacques says so; skip every commit step.
- Sentence case. Buttons and action links start with a verb. Technologies are plain text, not tags.
- Background starts at Webwiser, March 2026.
- No client, vendor or volume details about work projects.
- Works at 375px and 1280px, by keyboard, WCAG 2.1 AA; touch targets at least 44px.
- Case study facts come from Jacques. Never invent one: ask, then write.
- Explain each part as it is built. Jacques asked to skip the "Ask first" questions; take facts from the Tuiswys repositories instead, and have Jacques check them.

## Review Focus

- A visitor opens the URL of an unpublished project: they get the 404 page, and nothing links there (Task 2, Task 4).
- No CV exists yet: "Download CV" is absent, not broken (Task 3).
- The menu and contact links on a 375px phone: nothing wraps awkwardly or overflows (Task 3, Task 6).
- A keyboard user lands on any page: the first Tab offers "Skip to content" and focus is visible (Task 1, Task 6).
- A project with no screenshot or live link: its page and home entry still look complete (Task 4).

## Files

| File | Responsibility |
|---|---|
| `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `vitest.config.mts`, `vitest.setup.ts`, `.gitignore` | Tooling, same settings as Tuiswys |
| `app/layout.tsx`, `app/globals.css` | Page shell, font, tokens and all styles |
| `app/page.tsx` | Home page |
| `app/work/[slug]/page.tsx` | Case study page |
| `app/not-found.tsx` | 404 page |
| `components/Header.tsx`, `components/Footer.tsx`, `components/ContactLinks.tsx`, `components/SystemDiagram.tsx`, `components/CaseStudyView.tsx` | Shared pieces |
| `lib/types.ts`, `lib/data.ts`, `lib/projects.ts` | Types, content, lookups |
| `design/home-palette.html` | Approved mockup, for reference |
| `AGENTS.md`, `CLAUDE.md`, `PROJECT.md` | Working notes, as in Tuiswys |

`hooks/`, `context/`, `test/` and `deploy/` are created when a file needs them.

---

### Task 1: Project setup and page shell

**Files:** Create the tooling files above, `app/layout.tsx`, `app/globals.css`, a minimal `app/page.tsx`, `CLAUDE.md`, `PROJECT.md`, `design/home-palette.html`. Test: `app/page.test.tsx`.

**Interfaces:**
- Produces: `RootLayout`, which renders a "Skip to content" link to `#content`, then `{children}`. Each page renders its own `<main id="content">`. CSS classes `.wrap`, `.btn`, `.row`, `.dark`.

**Ask first:** what does `output: "export"` give us, and what does it rule out?

- [ ] **Step 1:** `git init -b main`. Copy the scripts and tool versions from the Tuiswys `package.json`, dropping `@auth0/auth0-spa-js`, `@phosphor-icons/react` and `lenis`, and adding `gsap` and `@gsap/react`; name it `portfolio`. Copy the config files unchanged, dropping comments about Tuiswys. Run `npm install`.
- [ ] **Step 2: Write the failing test** in `app/page.test.tsx`:

```tsx
it("says what Jacques does", () => {
  render(<HomePage />);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("C# and .NET backend developer in Cape Town");
  expect(screen.getByRole("main")).toHaveAttribute("id", "content");
});
```

- [ ] **Step 3:** Run `npm test`. Expected: FAIL, `HomePage` not found.
- [ ] **Step 4:** Implement the layout, global styles (tokens, base type, `:focus-visible` outline in orange on dark and prussian blue on light) and the minimal home page. Site title: "Jacques du Toit | .NET backend developer".
- [ ] **Step 5:** Run `npm test && npm run lint && npm run typecheck && npm run build`. Expected: all pass and `out/index.html` exists.
- [ ] **Step 6:** Commit: `git add -A && git commit -m "Set up site and page shell"`. Check `git status` first for anything that should not be committed.

### Task 2: Content and lookups

**Files:** Create `lib/types.ts`, `lib/data.ts`, `lib/projects.ts`. Test: `lib/projects.test.ts`.

**Interfaces:**
- Produces, in `lib/types.ts`:

```ts
export type NodeKind = "own" | "store" | "outside";
export interface DiagramLayer { nodes: { label: string; kind: NodeKind }[]; leadsTo?: string } // leadsTo: words on the arrow to the next layer
export interface CaseStudy { problem: string[]; diagram: DiagramLayer[]; decisions: { title: string; why: string }[]; result: string[] }
export interface Project {
  slug: string; title: string; summary: string; tech: string[]; linkLabel: string;
  published: boolean; caseStudy: CaseStudy;
  image?: { src: string; alt: string; width: number; height: number };
  liveUrl?: string;
}
export interface Contact { email: string; github: string; linkedin: string; cv: string | null }
```

- Produces, in `lib/data.ts`: `PROJECTS: Project[]`, `CONTACT: Contact`, `BACKGROUND: { period: string; role: string; place: string; detail: string }[]`.
- Produces, in `lib/projects.ts`: `publishedProjects(projects?: Project[]): Project[]` and `findProject(slug: string, projects?: Project[]): Project | undefined`, both defaulting to `PROJECTS`. `findProject` ignores unpublished projects.

**Ask first:** why keep content in one data file instead of writing it into the pages?

- [ ] **Step 1: Write the failing tests:** `publishedProjects` leaves out a project with `published: false` and keeps order; `findProject` returns `undefined` for an unpublished slug and for an unknown slug; slugs in `PROJECTS` are unique; every published project has at least one entry in `problem`, `diagram`, `decisions` and `result`.
- [ ] **Step 2:** Run `npx vitest run lib`. Expected: FAIL.
- [ ] **Step 3:** Implement. Slugs: `tuiswys`, `planning-integration`, `shopify-events`. All three start with `published: false` and empty case studies; summaries come from the mockup. `CONTACT` uses the email, GitHub and LinkedIn addresses in the Claude Design template, with `cv: null`.
- [ ] **Step 4:** Run `npx vitest run lib`. Expected: PASS.
- [ ] **Step 5:** Commit: `Add project content and lookups`.

### Task 3: Header, footer and contact links

**Files:** Create `components/Header.tsx`, `components/Footer.tsx`, `components/ContactLinks.tsx`, each with a `.test.tsx`. Modify `app/layout.tsx`, `app/globals.css`.

**Interfaces:**
- Consumes: `CONTACT`, `Contact`.
- Produces: `Header()`, `Footer()`, `ContactLinks({ contact = CONTACT, show }: { contact?: Contact; show: ("cv" | "github" | "linkedin")[] })`. The email button always shows.

**Ask first:** the menu wrapped on phones in the mockup. What would you drop or shorten?

- [ ] **Step 1: Write the failing tests:** "Email Jacques" links to `mailto:` plus the address; with `cv: null`, no "Download CV" link; with `cv: "/cv.pdf"`, it links there; the header has a home link named "Jacques du Toit", "View work" to `/#work` and "Get in touch" to `/#contact`; the footer has `id="contact"` and shows GitHub and LinkedIn.
- [ ] **Step 2:** Run `npx vitest run components`. Expected: FAIL.
- [ ] **Step 3:** Implement and add both to the layout. At 375px the name and both links fit on one row, or the name takes its own row; never one stray link.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `Add header, footer and contact links`.

### Task 4: Case study page and diagram

**Files:** Create `components/SystemDiagram.tsx`, `components/CaseStudyView.tsx`, `app/work/[slug]/page.tsx`, `app/not-found.tsx`, with tests for each. Modify `app/globals.css`.

**Interfaces:**
- Consumes: `findProject`, `publishedProjects`, `DiagramLayer`, `Project`.
- Produces: `SystemDiagram({ layers, label }: { layers: DiagramLayer[]; label: string })`, plain HTML: a `figure` named by `label`, one list per layer, the `leadsTo` words between layers. Kinds: `own` is filled prussian blue, `store` is filled alabaster grey, `outside` is outlined only, with a text key. Layers and arrows appear in order, once, when the diagram scrolls into view.
- Produces: `CaseStudyView({ project, next }: { project: Project; next?: Project })`, exported from `components/CaseStudyView.tsx` so it can be tested without routing.

**Ask first:** a hiring manager reads one section of this page. Which one, and what must it prove?

- [ ] **Step 1: Write the failing tests:** headings appear in the order "The problem", "How it fits together", "Decisions and why", "The result"; no image or "Visit" link when `image` and `liveUrl` are missing; "Visit Tuiswys" points at `liveUrl` when present; no next link when `next` is undefined; the diagram shows every node label, every `leadsTo` and the key; `generateStaticParams` returns only published slugs.
- [ ] **Step 2:** Run the new tests. Expected: FAIL.
- [ ] **Step 3:** Implement. The page sets `dynamicParams = false`, calls `notFound()` when `findProject` returns `undefined`, and sets its own title and description from the project. Static export rejects empty params, so when nothing is published `generateStaticParams` returns one placeholder slug, `none-yet`, which renders the 404 page. The 404 page says the page isn't here and links "Go to the home page".
- [ ] **Step 4:** Run `npm test && npm run build`. Expected: PASS, and no `planning-integration` or `shopify-events` page in `out/work/`.
- [ ] **Step 5:** Commit: `Add case study pages`.

### Task 5: Tuiswys content and home page

**Files:** Modify `lib/data.ts`, `app/page.tsx`, `app/page.test.tsx`, `app/globals.css`. Create `public/images/tuiswys-home.png`.

**Interfaces:** Consumes everything above.

**Ask first, one at a time:** what problem did the client have before Tuiswys? Which two or three decisions are you proudest of, and what did you turn down? What changed for the client? What do you do day to day at Webwiser?

- [ ] **Step 1:** Write Jacques's answers into the Tuiswys `caseStudy` and `BACKGROUND`, check the wording with them, and set Tuiswys to `published: true`. Take a fresh 1280x800 screenshot of `https://tuiswys.com`.
- [ ] **Step 2: Write the failing tests:** "View Tuiswys" links to `/work/tuiswys`; an unpublished project's title does not appear; `BACKGROUND` starts with Webwiser and shows its detail; section order is introduction, Tuiswys, other work, background; the other-work section is left out when no other project is published.
- [ ] **Step 3:** Run `npx vitest run app/page.test.tsx`. Expected: FAIL.
- [ ] **Step 4:** Implement the home page to match `design/home-palette.html`. The Tuiswys section carries `id="work"`.
- [ ] **Step 5:** Run `npm test && npm run build`. Expected: PASS.
- [ ] **Step 6:** Commit: `Add Tuiswys case study and home page`.

### Task 6: Browser check and CI

**Files:** Create `.github/workflows/ci-cd.yml` (install, lint, typecheck, test, build; no deploy job). Modify `PROJECT.md` and whatever the checks turn up.

- [ ] **Step 1:** Serve `out/` and check `/`, `/work/tuiswys` and a missing page in Chrome at 375px and 1280px: no sideways scrolling, no awkward menu wrap, no console errors.
- [ ] **Step 2:** Tab through each page: "Skip to content" comes first, focus is always visible, every control is reachable.
- [ ] **Step 3:** Run the `vectorlab-ux-skills:ux-audit` skill and fix real problems.
- [ ] **Step 4:** Run `npm test && npm run lint && npm run typecheck && npm run build`. Expected: all pass.
- [ ] **Step 5:** Commit: `Add CI and fix browser check findings`.

## After this plan

Each of these needs something from Jacques first:

- **Going live:** domain and hosting. Adds `deploy/`, the deploy job and share previews, which need the final address.
- **Work case studies:** Webwiser's permission, then the facts, then `published: true`.
- **CV:** the PDF, then `CONTACT.cv`.
- **3D diagrams:** once the site is live.
