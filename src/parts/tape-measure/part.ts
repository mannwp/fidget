import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-25T10:08",
  name: "Tape Measure", role: "Text area", type: "Inputs", span: 6, bg: PAPER, ink: INK,
  also: "textarea character counter limit count message comment bio multiline",
  line: "The blade runs out as you type. Go past the limit and it can no longer hold itself up.",
  seo: "A React textarea whose character limit is a steel tape measure. The blade runs out as you type, buckles past the limit and reels back in when you cut words.",
  use: "Short texts with a real limit, such as a bio, a review or a note to a courier.",
  avoid: "Long writing, or a field where any length will do.",
  keys: "Works like any text area. The count is read out when you pause",
} satisfies Entry;
