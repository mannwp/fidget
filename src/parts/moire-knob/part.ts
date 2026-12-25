import { NIGHT, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-25T13:21",
  name: "Moire Knob", role: "Knob", type: "Inputs", span: 6, bg: NIGHT, ink: "#ffffff",
  also: "dial rotary volume gain synth audio moire",
  line: "Two discs of fine lines. One turns by a hair, and the light that gets through both swings right round.",
  seo: "A React knob made of two discs of fine lines. One turns a few degrees and the moiré beam swings right round to the value. Drag it or use the arrow keys.",
  use: "Volume, brightness, gain: a level set by feel, with room around it.",
  avoid: "Exact numbers. A text field is quicker.",
  keys: "Arrow keys change the value by one step, Page Up and Page Down by more, Home and End go to the limits",
} satisfies Entry;
