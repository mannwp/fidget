import { NIGHT, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-25T10:00",
  name: "Stress Range", role: "Range slider", type: "Inputs", span: 7, small: true, bg: NIGHT, ink: "#ffffff",
  also: "price filter min max dual double two thumb slider",
  line: "Two rollers squeeze clear gel. The tighter the range, the more colours the stress brings out.",
  seo: "A React range slider with two thumbs that squeeze clear gel. Stress shows as bands of colour, as in polarised light. Native inputs, keyboard and touch support.",
  use: "A price or date filter where people narrow a range down.",
  avoid: "Exact numbers people already know. Give them two number fields.",
  keys: "Tab moves between the ends. Arrow keys, Page Up, Page Down, Home and End move them",
} satisfies Entry;
