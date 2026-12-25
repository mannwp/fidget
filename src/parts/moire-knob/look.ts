import { $, slide, type Look } from "@/site/moves";

export default ((t, live) => slide($(t, "[type=range]"), live, [22, 70])) satisfies Look;
