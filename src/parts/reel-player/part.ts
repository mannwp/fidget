import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-25T10:07", place: 18,
  name: "Reel Player", role: "Audio player", type: "Content", span: 6, bg: PAPER, ink: INK,
  also: "sound music podcast voice message recording play pause tape seek",
  line: "Tape winds from the left reel to the right. The two reels show how much is left.",
  seo: "A React audio player with two tape reels. Tape winds from one to the other as it plays, so the reels show how much is left. Native audio and a real seek slider.",
  use: "One recording worth listening to, such as a voice note, an interview or a song.",
  avoid: "Long playlists, or short sounds that need no position.",
  keys: "Space plays and pauses. On the slider, Arrow keys move five seconds and Home goes to the start",
} satisfies Entry;
