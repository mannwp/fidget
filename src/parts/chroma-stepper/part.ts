import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T12:15",
  name: "Chroma Stepper", role: "Progress steps", type: "Navigation", span: 7, bg: PAPER, ink: INK,
  also: "wizard checkout onboarding multi step",
  line: "Ink soaks through filter paper to the step you are on, and splits into its colours on the way.",
  seo: "A React progress stepper based on paper chromatography. Ink wicks along filter paper to the current step and separates into bands of colour as it goes.",
  use: "Checkouts, onboarding and other flows with three to six steps.",
  avoid: "Steps with long names, or flows that branch.",
  keys: "Tab to a step and press Enter",
} satisfies Entry;
