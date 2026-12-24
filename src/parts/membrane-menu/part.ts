import { INK, type Entry } from "../../data/part.ts";

export default {
  added: "2026-12-24T18:00",
  name: "Membrane Menu", role: "Menu", type: "Navigation", span: 5, bg: "#dcdad4", ink: INK,
  also: "dropdown drop down popover actions context more options",
  line: "Something moves about under the rubber and lifts the item you are on.",
  seo: "An animated React dropdown menu under a sheet of rubber. A bar slides beneath it and lifts the current item. Arrow keys, type to find, native popover, no packages.",
  use: "A short list of actions behind one button.",
  avoid: "Choosing a value in a form, or more items than fit on a phone.",
  keys: "Arrows, Home and End move. Letters jump. Enter picks, Escape closes",
} satisfies Entry;
