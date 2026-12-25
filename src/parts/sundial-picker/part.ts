import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-25T13:20",
  name: "Sundial Picker", role: "Time picker", type: "Inputs", span: 6, bg: PAPER, ink: INK,
  also: "clock hour minutes appointment booking schedule timepicker",
  line: "Drag the shadow to the time you want. The light goes from low and orange to white and back.",
  seo: "A React time picker that works like a sundial. Drag the shadow round the stone and the sun moves, low and orange at the ends of the day. Keyboard friendly.",
  use: "One time of day between six and six: a visit, a delivery, a lesson.",
  avoid: "Evenings and nights. A sundial has none.",
  keys: "Arrow keys move the shadow one step, Page Up and Page Down go further, Home and End go to the first and last time",
} satisfies Entry;
