export const types = ["Buttons", "Inputs", "Navigation", "Feedback", "Content"] as const;

export interface Part {
  /** The folder it lives in, src/parts/<slug>. */
  slug: string;
  /** When it was made, as "2026-12-24T12:00". The landing page shows the oldest first. */
  added: string;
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
  /** Share of a landing page row, out of 12. Rows fill themselves, so it does not have to add up. */
  span: number;
}

/** What a part.ts holds. The slug comes from its folder. */
export type Entry = Omit<Part, "slug">;

export const INK = "#14151a";
export const PAPER = "#f3f3f2";
export const NIGHT = "#0c0d0f";

/** Landing page order. The slug settles a tie, so two parts made at the same minute are never a problem. */
export const inOrder = (parts: Part[]) => parts.sort((a, b) => a.added.localeCompare(b.added) || a.slug.localeCompare(b.slug));
