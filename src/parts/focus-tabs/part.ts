import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T12:12", place: -5,
  name: "Focus Tabs", role: "Tabs", type: "Navigation", span: 7, small: true, bg: PAPER, ink: INK,
  also: "tab bar panels",
  line: "One tab is in focus and the rest are not. Changing tab pulls focus, as a lens does.",
  seo: "Animated React tabs that behave like a camera lens. The active tab is sharp, the others blur with distance, and switching racks focus between them.",
  use: "Two to six short panels on a page with large type.",
  avoid: "Tabs people switch between all day.",
  keys: "Arrow keys, Home and End move between tabs",
} satisfies Entry;
