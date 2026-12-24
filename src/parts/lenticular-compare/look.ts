import { $, slide, type Look } from "@/site/moves";

export default ((t, live) => slide($(t, "input"), live, [92, 40])) satisfies Look;
