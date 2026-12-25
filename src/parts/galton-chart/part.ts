import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-25T13:24",
  name: "Galton Chart", role: "Histogram", type: "Content", span: 7, bg: PAPER, ink: INK,
  also: "bar chart graph distribution data analytics beads bell curve",
  line: "A histogram that is poured. Beads bounce down through the pins and pile up into your data.",
  seo: "A React histogram poured like a Galton board. Beads bounce down through pins and pile up into your data. Point at a column or use arrow keys to read it.",
  use: "How something is spread out: ages, delivery times, scores.",
  avoid: "Groups with no order, or small differences that matter.",
  keys: "Arrow keys go from group to group and read each one",
} satisfies Entry;
