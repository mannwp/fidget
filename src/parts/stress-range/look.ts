import { $, slide, type Look } from "@/site/moves";

export default ((t, live) => slide($(t, "[aria-label=Highest]"), live, [150, 240])) satisfies Look;
