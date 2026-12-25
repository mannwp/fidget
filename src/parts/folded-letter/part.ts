import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-25T10:06",
  name: "Folded Letter", role: "Dialog", type: "Feedback", span: 5, small: true, bg: PAPER, ink: INK,
  also: "modal popup window confirm confirmation alert overlay",
  line: "A letter folded in three. It opens along its creases and folds up again when you are done.",
  seo: "An animated React dialog that unfolds like a letter, crease by crease, and folds away when closed. Built on the native modal dialog, with focus and Escape.",
  use: "A short message or a decision that has to come before anything else.",
  avoid: "News people did not ask for, and long forms.",
  keys: "Tab stays inside, Escape closes it and puts you back where you were",
} satisfies Entry;
