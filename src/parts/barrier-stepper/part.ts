import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T12:13",
  name: "Barrier Stepper", role: "Number stepper", type: "Inputs", span: 5, small: true, bg: PAPER, ink: INK,
  also: "quantity counter plus minus",
  line: "Three numbers sliced into one picture. A sliding line screen decides which you see.",
  seo: "A React number stepper animated with a barrier grid. Digits are sliced and interleaved, and a sliding screen of lines turns one number into the next.",
  use: "Small counts: guests, tickets, copies.",
  avoid: "Large ranges, where typing the number is faster.",
  keys: "Arrow keys step, Page Up and Page Down jump by ten, Home and End go to the limits",
} satisfies Entry;
