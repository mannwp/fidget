import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-25T10:04",
  name: "Wet Signature", role: "Signature pad", type: "Inputs", span: 7, bg: PAPER, ink: INK,
  also: "sign draw pen contract autograph canvas",
  line: "A fountain pen on paper. Go slowly and the ink pools, then it dries from shiny to matt.",
  seo: "A React signature pad that writes like a fountain pen. Slow strokes pool wider and wet ink dries to matt. Gives a PNG, and people can type their name instead.",
  use: "Signing for a delivery, a quote or a short agreement.",
  avoid: "Signatures that need proof of who signed. This makes a picture and nothing more.",
  keys: "Type your name in place of drawing it. Tab reaches Clear",
} satisfies Entry;
