import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-25T13:22", place: 14,
  name: "Fan Deck", role: "Colour picker", type: "Inputs", span: 6, bg: PAPER, ink: INK,
  also: "color picker swatches palette paint variant product option",
  line: "Paint strips on one rivet. Pick one and the strips lying over it swing aside.",
  seo: "A React colour picker that opens like a painter's fan deck. Strips turn on one rivet and swing aside to show the one you pick. Native radio buttons, no dependencies.",
  use: "Choosing one of a few named colours: a wall, a bike, a label.",
  avoid: "Any colour at all. It holds a dozen.",
  keys: "Tab opens the deck, arrow keys go from strip to strip",
} satisfies Entry;
