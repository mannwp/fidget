import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T12:11", place: 4,
  name: "Fogged Secret", role: "Secret reveal", type: "Content", span: 7, bg: PAPER, ink: INK,
  also: "password api key spoiler hidden",
  line: "Recovery codes behind misted glass. Wipe a patch to read it, and it fogs over again.",
  seo: "A React component that hides secrets behind fogged glass. Wipe with a finger to read recovery codes or API keys, then watch the mist close over again.",
  use: "Recovery codes, API keys, a balance, a spoiler.",
  avoid: "Real protection. The text is in the page and only covered up.",
  keys: "Enter on the eye button wipes the whole pane or lets it fog",
} satisfies Entry;
