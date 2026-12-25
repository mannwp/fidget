import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T12:17", place: -8,
  name: "Vellum Toasts", role: "Toast notifications", type: "Feedback", span: 5, bg: PAPER, ink: INK,
  also: "alert message snackbar notification",
  line: "Messages on tracing paper. They float down onto a pile you can half see through.",
  seo: "Toast notifications for React on sheets of tracing paper. Each one floats down on the pile, and older messages show through until you spread them out.",
  use: "Short confirmations and errors: sent, saved, declined.",
  avoid: "Anything people must act on. Use a dialog.",
  keys: "Tab spreads the pile, Enter on the cross dismisses",
} satisfies Entry;
