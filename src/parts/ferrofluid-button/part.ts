import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T12:00", place: 1,
  name: "Ferrofluid Button", role: "Button", type: "Buttons", span: 5, small: true, bg: PAPER, ink: INK,
  also: "cta call to action submit",
  line: "Magnetic liquid. It grows spikes towards your pointer before you get there.",
  seo: "A React button made of ferrofluid. Black magnetic liquid raises spikes towards the pointer and ripples when pressed. Real button element, no dependencies.",
  use: "The one action a page is built around: request access, join, buy.",
  avoid: "Rows of buttons, or anything destructive.",
  keys: "Enter and Space press it, as with any button",
} satisfies Entry;
