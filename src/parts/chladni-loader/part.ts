import { NIGHT, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T12:10",
  name: "Chladni Loader", role: "Loader", type: "Feedback", span: 5, bg: NIGHT, ink: "#ffffff",
  also: "spinner loading wait",
  line: "Sand on a vibrating plate. Each new note shakes it into another figure.",
  seo: "A React loading indicator made of sand on a vibrating plate. Every few seconds a new note shakes thousands of grains into another Chladni figure.",
  use: "Waits of more than a few seconds on a screen with nothing else to look at.",
  avoid: "Inline spinners inside buttons and rows.",
  keys: "Nothing to operate. The label is announced once",
} satisfies Entry;
