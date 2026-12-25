import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-25T10:12", place: -1,
  name: "Magnet List", role: "Sortable list", type: "Inputs", span: 5, bg: PAPER, ink: INK,
  also: "drag and drop reorder rearrange order priority rank dnd",
  line: "Every strip is a magnet and they repel. Bring one near and the others back away before it touches.",
  seo: "A sortable React list made of magnetic strips. Drag one and its neighbours are pushed aside before it touches them. Works by mouse, touch and keyboard.",
  use: "Putting a short list in order, such as priorities, running order or playlist.",
  avoid: "Lists longer than the screen, or moving things between lists.",
  keys: "Space picks a strip up and puts it down. Arrow keys, Home and End move it. Escape puts it back",
} satisfies Entry;
