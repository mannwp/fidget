import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T12:06", place: 6,
  name: "Highlighter Calendar", role: "Date range picker", type: "Inputs", span: 5, bg: PAPER, ink: INK,
  also: "datepicker calendar booking schedule",
  line: "Pick a start and the marker follows you to the end, row by row.",
  seo: "A date range picker for React that marks days with highlighter ink. The stroke follows your pointer across the weeks and pools where the pen stops.",
  use: "Stays, leave and any other from and to.",
  avoid: "Dates years away, such as a birthday. A text field is quicker.",
  keys: "Arrow keys move by day and week, Enter picks",
} satisfies Entry;
