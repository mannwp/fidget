import { NIGHT, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T12:19",
  name: "Frost Progress", role: "Progress bar", type: "Feedback", span: 7, small: true, bg: NIGHT, ink: "#ffffff",
  also: "upload download percent",
  line: "Ice branches along the glass as far as the work has got.",
  seo: "An animated React progress bar that freezes over. Ice crystals branch along dark glass as the value rises and thaw when it falls. Accessible progressbar.",
  use: "Uploads, exports and backups that take from seconds to minutes.",
  avoid: "Many bars at once, or bars under ten pixels tall.",
  keys: "Nothing to operate. The value is exposed to screen readers",
} satisfies Entry;
