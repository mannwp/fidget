import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T19:20", place: 12,
  name: "Zip Accordion", role: "Accordion", type: "Content", span: 12, bg: PAPER, ink: INK,
  also: "faq questions collapse expand disclosure details show more",
  line: "The line under each question is a zip. Open one and the teeth let go.",
  seo: "An animated React accordion where the line under each question is a zip. The slider runs across, the teeth let go, and the answer opens. Real headings and buttons.",
  use: "A short list of questions, or details most people can skip.",
  avoid: "Text everyone should read, or long lists of settings.",
  keys: "Enter and Space open and close",
} satisfies Entry;
