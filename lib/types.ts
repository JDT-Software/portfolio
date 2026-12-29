export interface Contact {
  email: string;
  github: string;
  linkedin: string;
  /** Path to the PDF in public/, or null until there is one. */
  cv: string | null;
}

export interface Project {
  title: string;
  summary?: string;
  points: { label?: string; text: string }[];
}
