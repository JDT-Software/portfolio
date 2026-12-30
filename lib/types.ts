export interface Contact {
  email: string;
  github: string;
  linkedin: string;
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

export interface Project {
  title: string;
  summary?: string;
  problem: Copy;
  /** Leave out when there is nothing to say. */
  result?: Copy;
  points: { label?: string; text: string }[];
}
