import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-25T10:02", place: 7,
  name: "Flipdot Timer", role: "Countdown", type: "Feedback", span: 6, bg: PAPER, ink: INK,
  also: "timer clock count down seconds expires resend flip dot",
  line: "A flip-dot sign. Each second, only the discs that have to change turn over.",
  seo: "A React countdown timer on a flip-dot sign. Only the discs that change turn over each second. It stays right in a background tab and calls you once at zero.",
  use: "A short wait that people watch, such as asking for a new code or the end of a sale.",
  avoid: "Several timers on one page, or a wait of many hours.",
  keys: "Nothing to press. Screen readers can read the time and are told when it ends",
} satisfies Entry;
