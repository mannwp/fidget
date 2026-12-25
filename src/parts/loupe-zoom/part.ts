import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-25T10:10",
  name: "Loupe Zoom", role: "Image zoom", type: "Content", span: 7, bg: PAPER, ink: INK,
  also: "magnifier magnify photo product picture enlarge lens",
  line: "A loupe comes down on the picture. Its glass bends the edges and splits them into colours.",
  seo: "A React image zoom that works like a loupe on a print. The glass follows the pointer, bends the picture near its rim and splits the colours. Keyboard and touch.",
  use: "Product photos, maps and prints with detail worth a closer look.",
  avoid: "Small pictures. The glass can only show detail the file already holds.",
  keys: "Enter sets the glass down, Arrow keys move it, Escape takes it away",
} satisfies Entry;
