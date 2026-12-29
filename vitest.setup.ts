import "@testing-library/jest-dom/vitest";

// jsdom has no matchMedia, which GSAP asks about motion preferences. Nothing
// matches here, so components render as they do with reduced motion.
window.matchMedia = (query) =>
  ({ matches: false, media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList;
