import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T12:08",
  name: "Raking Nav", role: "Navigation", type: "Navigation", span: 6, bg: PAPER, ink: INK,
  also: "menu sidebar links header",
  line: "Raised letters under a low lamp. Point at a link and every shadow swings round.",
  seo: "A React navigation menu in raised letters lit from the side. The lamp slides to the link you point at, and every other word casts a shadow away from it.",
  use: "A short menu with room around it: a museum, a studio, a full screen menu.",
  avoid: "Dense sidebars, or more than eight links.",
  keys: "Tab moves the lamp from link to link",
} satisfies Entry;
