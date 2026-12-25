import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T12:05",
  name: "Crystal Button", role: "Hold to confirm", type: "Buttons", span: 5, small: true, bg: PAPER, ink: INK,
  also: "long press destructive danger remove",
  line: "Liquid crystal that changes colour with the heat of your finger. Hold until it is hot all over.",
  seo: "A hold to confirm button for React made of thermochromic liquid crystal. Heat spreads from your finger in rings of colour until the action is confirmed.",
  use: "Actions that are hard to undo: delete a workspace, send to everyone, close an account.",
  avoid: "Everyday actions. Nobody wants to hold a save button.",
  keys: "Hold Space or Enter to heat it",
} satisfies Entry;
