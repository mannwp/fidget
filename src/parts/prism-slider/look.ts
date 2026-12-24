import { $, slide, type Look } from "@/site/moves";

export default ((t, live) => slide($(t, "input"), live, [74, 24])) satisfies Look;
