import { INK, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T18:15",
  name: "Punch Code", role: "One-time code", type: "Inputs", span: 7, bg: "#e6e4de", ink: INK,
  also: "otp pin verification two factor 2fa sms input digits",
  line: "Every digit is punched out of the card, and the light behind comes through.",
  seo: "An animated React one-time code input. Each digit is punched out of card and light comes through the hole. Paste, autofill, one native input, no packages.",
  use: "Codes from a text message, an email or an authenticator app.",
  avoid: "Passwords and card numbers. The digits are shown large.",
  keys: "Digits, Backspace and paste",
} satisfies Entry;
