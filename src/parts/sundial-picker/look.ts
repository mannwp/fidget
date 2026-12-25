import { $, slide, type Look } from "@/site/moves";

export default ((t, live) => slide($(t, "[type=range]"), live, [1020, 870])) satisfies Look;
