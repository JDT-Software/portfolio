import type { Contact, Copy, Picture, Project, Said, Stub } from "./types";

/**
 * Anything written as { stub: "…" } is still to come from Jacques. The page
 * marks it "To add". Replace the whole { stub } with the real words to fill it.
 */

export const INTRO = {
  name: "Jacques du Toit",
  role: "C# and .NET backend developer in Cape Town",
  lead: "I build APIs and integrations that move orders and stock between online shops and business systems.",
};

/** Put the picture in public/images, then use { src: "/images/…", alt: "…" }. */
export const PHOTO: Picture | Stub = { stub: "photo of me" };

export const STORY: { title: string; text: string; moments: { label: string; text: Copy }[] } = {
  title: "Before code",
  text: "I managed packhouse teams in citrus and worked with automated fruit-sizing software. It taught me that once you know what to measure, the solution is usually in the numbers.",
  moments: [
    { label: "A problem I solved", text: "I used a Globalscan 6, a camera-based fruit sorter, to its full potential. I widened its defect detection criteria, so it looked for more kinds of faults." },
    { label: "What changed", text: "More detailed faults were sortable." },
    { label: "How it led to code", text: "I wanted to know more about how a computer communicates with a machine, and how automation works." },
  ],
};

export const CONTACT: Contact = {
  email: "devwithjacques@gmail.com",
  github: "https://github.com/JDT-Software",
  linkedin: "https://www.linkedin.com/in/jacques-du-toit-848b3a288",
  cv: null,
};

export const WORK = {
  title: "At work",
  role: "Junior Backend Engineer, Webwiser",
  period: "March 2026 to now",
};

/** The biggest project. It gets the most room on the page. Name no clients, or systems that point to one. */
export const MAIN_PROJECT: Project = {
  title: "ERP and supply chain planning integration",
  summary:
    "I was the main developer, with senior guidance. It's a .NET service connecting an ERP to a demand-planning system.",
  problem: "An ERP and a demand-planning system had to share orders, products, stock and suppliers, and turn recommended orders into purchase orders.",
  result: { stub: "what got better for the people using it, with a number if possible" },
  points: [
    { label: "Data sync", text: "adapted an existing event-processing framework to sync orders, products, stock and suppliers, with rate limiting and retries for ERP requests." },
    { label: "Daily export", text: "after the nightly sync, builds eight data files and a control file and sends them over SFTP. Building and sending are separate, so a failed upload can be retried." },
    { label: "Purchase orders back", text: "validates recommended orders, groups them by supplier, prices them from past orders and creates ERP drafts for approval. Redis records completed steps, so a retry within 48 hours skips them." },
    { label: "Catching gaps", text: "hourly reconciliation of purchase orders, hourly polling for stock movements and email alerts for broken webhook subscriptions." },
    { label: "Coverage", text: "stock adjustments, transfers, stock in transit and order ingestion for a second region." },
    { label: "Delivery", text: "unit tests for the export and purchase order pipelines, plus the first Dockerfile and CI workflow." },
  ],
};

export const OTHER_PROJECTS: Project[] = [
  {
    title: "Archiving, vouchers and order flows",
    problem: { stub: "what was going wrong or slowing people down" },
    result: { stub: "what changed afterwards" },
    points: [
      { text: "Built the first version of batched archiving for old integration events, copying and counting records before deleting them." },
      { text: "Built Shopify voucher webhooks that cope with repeat deliveries and temporary failures." },
      { text: "Fixed a retry path that could create duplicate point-of-sale orders." },
      { text: "Set up a one-class-per-event pipeline structure and moved the first three order flows out of large shared classes." },
    ],
  },
  {
    title: "Second store support",
    problem: { stub: "why a second store was needed" },
    result: { stub: "what the business could do afterwards" },
    points: [
      { text: "Extended the API to support a second Shopify store without changing existing callers." },
      { text: "Built a background job that links customers to that store, with retries and failure-path tests." },
    ],
  },
];

export const TUISWYS = {
  title: "Tuiswys",
  summary:
    "An online shop for early-learning workbooks, with an admin panel so the owner can run it without a developer. I built it solo for a private client and host it myself.",
  tech: ".NET 10, ASP.NET Core, PostgreSQL, Next.js, Docker, Caddy, Cloudflare, GitHub Actions",
  url: "https://tuiswys.com",
  screenshot: "/images/tuiswys-home.webp",
};

export const UNDER_THE_HOOD = {
  title: "Under the hood",
  text: "Payment notifications are verified and repeats are ignored. The paid order, download access and queued email are saved together. Over 1,300 automated tests cover it.",
};

/** Only quote people who have agreed to it. */
export const QUOTES: Record<"work" | "tuiswys", Said | Stub> = {
  work: { stub: "a sentence from a senior at Webwiser, with their permission" },
  tuiswys: { stub: "a sentence from the owner of Tuiswys, with their permission" },
};

export const DECISION: { title: string; moments: { label: string; text: Copy }[] } = {
  title: "A decision I'm proud of",
  moments: [
    { label: "What broke", text: { stub: "the problem, in a sentence or two" } },
    { label: "What I tried", text: { stub: "the options I looked at" } },
    { label: "What I chose, and why", text: { stub: "the fix and the reason for it" } },
  ],
};

export const ABOUT: { title: string; moments: { label: string; text: Copy }[] } = {
  title: "About me",
  moments: [
    { label: "Why backend", text: { stub: "what I enjoy about this work" } },
    { label: "Learning now", text: { stub: "what I'm reading, building or practising" } },
    { label: "Away from the screen", text: { stub: "a hobby or two" } },
  ],
};

/** The components and steps themselves are in lib/pipeline.ts, next to their routes. */
export const PIPELINE = {
  title: "Event-driven integration",
  lead: "A simplified model of an integration I work on, using made-up data.",
};
