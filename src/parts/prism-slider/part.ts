import { NIGHT, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T12:04", place: 16,
  name: "Prism Slider", role: "Slider", type: "Inputs", span: 7, small: true, bg: NIGHT, ink: "#ffffff",
  also: "range knob volume",
  line: "White light goes in on the left. Everything past the thumb is a spectrum.",
  seo: "A React range slider with a glass prism as its thumb. A white beam enters on the left and leaves as a spectrum that widens as you drag. Native range input.",
  use: "Exposure, volume, opacity and other values people set by feel, on a dark screen.",
  avoid: "Light backgrounds. The beam needs the dark.",
  keys: "Arrow keys, Page Up, Page Down, Home and End, as in any range input",
} satisfies Entry;
