import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-25T13:23",
  name: "Tube Upload", role: "File upload", type: "Inputs", span: 6, bg: PAPER, ink: INK,
  also: "dropzone drag and drop attach attachment document pneumatic",
  line: "Your file goes by pneumatic tube. The capsule is as far along as the upload is.",
  seo: "A React file upload that sends your file by pneumatic tube. The capsule travels with the real progress and comes back if it fails. Drop a file or choose one.",
  use: "Sending one document at a time: a CV, a claim, a signed form.",
  avoid: "Many files at once.",
  keys: "Enter or Space on the button opens the file dialog",
} satisfies Entry;
