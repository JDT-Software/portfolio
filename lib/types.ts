export interface Contact {
  email: string;
  github: string;
  linkedin: string;
  /** Path to the PDF in public/, or null until there is one. */
  cv: string | null;
}

/** Something only Jacques can supply. The page shows it as "To add: …" until it is replaced. */
export interface Stub {
  stub: string;
}

export type Copy = string | Stub;

export interface Picture {
  src: string;
  /** What the picture shows, for people who can't see it. */
  alt: string;
}

export interface Said {
  text: string;
  name: string;
  role: string;
}

export interface Project {
  title: string;
  summary?: string;
  problem: Copy;
  result: Copy;
  points: { label?: string; text: string }[];
}
