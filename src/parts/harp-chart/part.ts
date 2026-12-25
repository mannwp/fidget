import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T12:02", place: 3,
  name: "Harp Chart", role: "Area chart", type: "Content", span: 8, bg: PAPER, ink: INK,
  also: "graph line chart sparkline analytics data",
  line: "An area chart strung like a harp. Run across it and the values ring.",
  seo: "A React area chart drawn with strings. Move across it to pluck them, hear the values as notes and read each point. Keyboard and screen reader friendly.",
  use: "One series over time, up to about thirty points, where the shape matters more than exact reading.",
  avoid: "Comparing several series, or data that dips below zero often.",
  keys: "Arrow keys step through the points and pluck each one",
} satisfies Entry;
