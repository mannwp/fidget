import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T19:00", place: 17,
  name: "Folded Stars", role: "Star rating", type: "Inputs", span: 5, small: true, bg: PAPER, ink: INK,
  also: "rate review score feedback stars",
  line: "Stars scored into paper. The ones you give fold up and turn gold.",
  seo: "An animated React star rating scored into paper. The stars you give fold up along their creases, turn gold and catch the light. Native radio buttons underneath.",
  use: "Asking for a rating after an order, a stay or a call.",
  avoid: "Showing an average such as 4.3. It only draws whole stars.",
  keys: "Arrows change the rating",
} satisfies Entry;
