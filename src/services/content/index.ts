// The site's content, in one place: pages ask for what they show (getDictatorPage(slug),
// getFrontPage(), …) and don't know where it comes from. Today that's Contentful; the move to
// Directus (DIRECTUS.md) replaces these modules' insides, not the pages.
export * from "./classification";
export * from "./dictators";
export * from "./fake-news";
export * from "./front-page";
export * from "./places";
export * from "./sitemap";
export type { Paged } from "./types";
