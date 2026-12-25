import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T12:16", place: 15,
  name: "Iron Filings", role: "Segmented control", type: "Inputs", span: 7, bg: PAPER, ink: INK,
  also: "radio group options pricing toggle",
  line: "The thumb is a magnet. Move it and thousands of filings line up again.",
  seo: "A React segmented control with a magnet for a thumb. Slide it to another option and iron filings swing round to follow its field. Real radio inputs.",
  use: "Two to four options with room around them, such as billing period or plan.",
  avoid: "Toolbars and tight layouts. The field needs space.",
  keys: "Arrow keys change the choice, as in any radio group",
} satisfies Entry;
