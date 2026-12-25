import { INK, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-25T13:27",
  name: "Bubble Tip", role: "Tooltip", type: "Feedback", span: 5, bg: "#c3ced6", ink: INK,
  also: "hint popover hover help info soap title",
  line: "A tip blown from soap film. Its colours drain while you read, and it pops when you leave.",
  seo: "A React tooltip blown from soap film. Colours swirl and drain down the bubble while you read, and it pops when you leave. Opens on hover and keyboard focus.",
  use: "A few words about a button that shows only an icon.",
  avoid: "Anything people must read. On touch it does not open.",
  keys: "Tab to the button blows it, Escape pops it",
} satisfies Entry;
