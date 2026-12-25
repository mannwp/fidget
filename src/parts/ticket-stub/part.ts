import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-25T10:09", place: 13,
  name: "Ticket Stub", role: "Slide to confirm", type: "Buttons", span: 6, bg: PAPER, ink: INK,
  also: "swipe to unlock redeem coupon voucher pass one time",
  line: "Pull the stub and the perforations part one by one. Nothing is used until the last one goes.",
  seo: "A React slide to confirm button made as a perforated ticket. Pull the stub and it tears tooth by tooth until it comes off. The Enter and Space keys work too.",
  use: "Something that can happen once, such as using a pass, a voucher or a free month.",
  avoid: "Actions people repeat, or anything they expect to undo.",
  keys: "Enter and Space tear it off",
} satisfies Entry;
