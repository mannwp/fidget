import { INK, PAPER, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-25T10:13", place: -2,
  name: "Fore Edge", role: "Pagination", type: "Navigation", span: 6, bg: PAPER, ink: INK,
  also: "pages pager next previous page numbers results",
  line: "An open book seen from the edge. Leaves turn from one stack to the other, so you see how far in you are.",
  seo: "Animated React pagination drawn as an open book seen from its edge. Leaves turn as you change page, and the two stacks show how far in you are. Links or buttons.",
  use: "Results or an archive where it helps to know how much is left.",
  avoid: "A feed that loads as you scroll, or two or three short pages.",
  keys: "Tab moves between the numbers and arrows, Enter turns to a page",
} satisfies Entry;
