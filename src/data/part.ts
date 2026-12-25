export const types = ["Buttons", "Inputs", "Navigation", "Feedback", "Content"] as const;

export interface Part {
  /** The folder it lives in, src/parts/<slug>. */
  slug: string;
  /** When it was made, as "2026-12-24T12:00". The landing page shows the newest first, between the parts with a place at the top and at the end. */
  added: string;
  /** A hand-picked place on the landing page. 1 is the very first and -1 the very last. New parts leave it out. */
  place?: number;
  name: string;
  /** The ordinary UI role it fills. */
  role: string;
  /** Where people look for it. */
  type: (typeof types)[number];
  /** Other words people search for. Used by the search on the landing page. */
  also: string;
  /** What happens, in one line. */
  line: string;
  /** Search description, 120 to 162 characters. */
  seo: string;
  use: string;
  avoid: string;
  keys: string;
  bg: string;
  ink: string;
  /** How much room it asks for on the landing page, 4 to 12. Each row shares its width out by it, so it does not have to add up. From 8 it gets about half a row. */
  span: number;
  /** The demo is never taller than 150px, so on the landing page two of these can share the height of one. */
  small?: true;
}

/** What a part.ts holds. The slug comes from its folder. */
export type Entry = Omit<Part, "slug">;

export const INK = "#14151a";
export const PAPER = "#f3f3f2";
export const NIGHT = "#0c0d0f";

const rank = ({ place = 1000 }: Part) => (place < 0 ? 2000 + place : place);
/** Landing page order: hand-picked, then the newest, then those kept for the end. The slug settles a tie, so two parts made at the same minute are never a problem. */
export const inOrder = (parts: Part[]) => parts.sort((a, b) => rank(a) - rank(b) || b.added.localeCompare(a.added) || a.slug.localeCompare(b.slug));
