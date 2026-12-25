import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T12:03", place: 2,
  name: "Mercury Switch", role: "Toggle", type: "Inputs", span: 4, small: true, bg: PAPER, ink: INK,
  also: "on off checkbox",
  line: "A bead of liquid metal that stretches, necks and pours across.",
  seo: "An animated React toggle switch with a bead of mercury for a thumb. The liquid metal stretches, necks and pours to the other side. Accessible switch role.",
  use: "A single setting that deserves some attention, such as quiet hours or a private mode.",
  avoid: "Long settings lists with a switch on every row.",
  keys: "Space and Enter flip it",
} satisfies Entry;
