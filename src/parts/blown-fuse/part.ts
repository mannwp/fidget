import { type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T19:10", place: 10,
  name: "Blown Fuse", role: "Error message", type: "Feedback", span: 7, bg: "#17181c", ink: "#f2f1ee",
  also: "error state retry try again failed offline alert problem",
  line: "The wire has burnt through. Try again and it glows until it holds, or blows.",
  seo: "An animated React error message with a retry button. A glass fuse has blown, its wire glows while you try again, and it holds or blows with your promise.",
  use: "A part of the page that failed to load and may work a second time.",
  avoid: "Mistakes in a form. Say those next to the field.",
  keys: "Enter tries again",
} satisfies Entry;
