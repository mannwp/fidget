import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-25T10:17", place: -4,
  name: "Needle Filter", role: "Filter", type: "Content", span: 6, bg: PAPER, ink: INK,
  also: "facets tags search results list narrow down edge notched punched cards",
  line: "A needle runs through a hole in every card. Cards notched there stay when it lifts the rest away.",
  seo: "A React filter list made of edge-notched cards. Pick a filter and a needle lifts away every card that does not match. Native checkboxes and a spoken count.",
  use: "Up to a dozen things and two to five yes or no filters.",
  avoid: "Long result lists, or filters with many choices each.",
  keys: "Tab moves between the filters and Space turns one on or off",
} satisfies Entry;
