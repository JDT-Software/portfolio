import type { Contact, Copy, Picture, Project, Stub } from "./types";

/**
 * Anything written as { stub: "…" } is still to come from Jacques. The page
 * marks it "To add". Replace the whole { stub } with the real words to fill it.
 */

/** The names on the right of the page, one per section of app/page.tsx and in the same order. */
export const SECTIONS = [
  { id: "intro", name: "Intro" },
  { id: "before-code", name: "Before code" },
  { id: "work", name: "My current role" },
  { id: "events", name: "Event-driven" },
  { id: "projects", name: "More projects" },
  { id: "tuiswys", name: "Tuiswys" },
  { id: "under-the-hood", name: "Tuiswys order flow" },
  { id: "about", name: "About me" },
  { id: "contact", name: "Get in touch" },
];

export const INTRO = {
  name: "Jacques du Toit",
  role: "C# and .NET backend developer in Cape Town",
  lead: "I build APIs and integrations that move orders and stock between online shops and business systems.",
};

/** Put the picture in public/images, then use { src: "/images/…", alt: "…" }. */
export const PHOTO: Picture | Stub = { src: "/images/jacques.webp", alt: "Jacques du Toit" };

export const STORY: { title: string; text: string; moments: { label: string; text: Copy }[] } = {
  title: "Before code",
  text: "I used to be a production manager in the citrus export industry and worked with automated fruit-sizing software. It taught me that once you know what to measure, the solution is usually in the numbers.",
  moments: [
    { label: "A problem I solved", text: "I used a camera-based fruit sorter to its full potential. I widened its defect detection criteria, so it looked for more kinds of faults." },
    { label: "What changed", text: "More detailed faults were sortable." },
    { label: "How it led to code", text: "I wanted to know more about how a computer communicates with a machine, and how automation works. So my journey began." },
  ],
};

export const CONTACT: Contact = {
  email: "devwithjacques@gmail.com",
  github: "https://github.com/JDT-Software",
  linkedin: "https://www.linkedin.com/in/jacques-du-toit-848b3a288",
};

export const WORK = {
  role: "Junior Backend Engineer, Webwiser",
  period: "March 2026 to now",
};

/** The biggest project. It gets the most room on the page. Name no clients, or systems that point to one. */
export const MAIN_PROJECT: Project = {
  title: "ERP and supply chain planning integration",
  summary:
    "A .NET middleware connecting an ERP to a demand-planning system.",
  problem: "An ERP and a demand-planning system had to share orders, products, stock and suppliers, and turn recommended orders into purchase orders.",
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
    problem: "Processed events piled up in the live tables. The same voucher webhook could arrive more than once, and retrying a failed order could create it again. The logic for many events sat in a few shared classes, the biggest around 1,700 lines.",
    result: "Old events move out of the live tables in batches, and nothing is deleted unless the archived count matches. Promotional voucher webhooks can safely repeat, and an order retry picks up at the payment step. The team later added cold storage and removed the old shared classes.",
    points: [
      { text: "Built one of the first versions of batched archiving for old integration events, copying and counting records before deleting them." },
      { text: "Built Shopify promotional voucher webhooks that cope with repeat deliveries and temporary failures." },
      { text: "Fixed a retry path that could create duplicate point-of-sale orders." },
      { text: "Set up a one-class-per-event pipeline structure and ported five order flows into it from large shared classes." },
    ],
  },
  {
    title: "Second store support",
    problem: "A second online store had its own address and access token, but the service was hardwired to the first one. Every call went to the first store, so customers couldn't be found or created in the second.",
    result: "One service now works with both stores. Each store has its own key, and code that doesn't give one still gets the first store. A customer's ID in the second store is saved separately, so it never overwrites the first.",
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
  /** The book turns through these, then opens on the screenshot. */
  pages: ["/images/tuiswys-color.webp", "/images/tuiswys-words.webp", "/images/tuiswys-math.webp"],
  screenshot: "/images/tuiswys-home.webp",
};

export const UNDER_THE_HOOD = {
  title: "Tuiswys order flow",
  text: "What happens behind the scenes when someone buys a download.",
};

export const ABOUT: { title: string; moments: { label: string; text: Copy }[] } = {
  title: "About me",
  moments: [
    { label: "Why backend", text: "It has its own logic, and that's what draws me to it." },
    { label: "Away from the screen", text: "Gardening, if that counts as a hobby. Sometimes it feels like a chore." },
  ],
};

/** The components and steps themselves are in lib/pipeline.ts, next to their routes. */
export const PIPELINE = {
  title: "Event-driven integration middleware",
  normal: "Webhook-driven ingestion: how one changed record gets from the ERP to the database.",
  inverse: "Inbound purchase order integration: how suggested purchases become draft purchase orders in the ERP.",
  note: "A simplified model of an integration I work on, using made-up data.",
};
