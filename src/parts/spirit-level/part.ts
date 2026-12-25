import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-25T10:15", place: -3,
  name: "Spirit Level", role: "Gauge", type: "Feedback", span: 5, bg: PAPER, ink: INK,
  also: "meter balance goal budget kpi deviation target stat",
  line: "On target, the bubble rests between the lines. Too much or too little and it drifts off.",
  seo: "A React gauge that works like a spirit level. The bubble rests between two lines when a value is on target and drifts to one side when it is over or under.",
  use: "A number that should be neither too low nor too high, such as hours or a budget.",
  avoid: "Progress towards an end, where more is always better.",
  keys: "Nothing to operate. Screen readers get the value and how far off it is",
} satisfies Entry;
