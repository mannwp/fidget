import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T12:01", place: 11,
  name: "Lenticular Compare", role: "Before and after", type: "Content", span: 7, bg: PAPER, ink: INK,
  also: "image comparison slider photo",
  line: "Two pictures in one ribbed print. Drag to tilt it and the first turns into the second.",
  seo: "A before and after image comparison for React that works like a lenticular print. Drag to tilt the ribbed sheet and one picture flips into the other.",
  use: "Two pictures of the same thing in two states: day and night, old and new, raw and graded.",
  avoid: "Pixel level comparison. The ribs soften fine detail.",
  keys: "Arrow keys tilt it, Home and End go to either picture",
} satisfies Entry;
