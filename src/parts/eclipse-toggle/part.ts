import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T12:09", place: 5,
  name: "Eclipse Toggle", role: "Theme toggle", type: "Inputs", span: 6, bg: PAPER, ink: INK,
  also: "dark mode light switch",
  line: "Dark mode by total eclipse, with the last bead of light and then the corona.",
  seo: "A dark mode toggle for React that eclipses the sun. The moon slides over, the last bead of light flares, and the corona appears. Works at any size.",
  use: "Switching a site between light and dark.",
  avoid: "Settings that have nothing to do with light.",
  keys: "Space and Enter flip it",
} satisfies Entry;
