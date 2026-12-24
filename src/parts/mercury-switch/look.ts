import { $, type Look } from "@/site/moves";

export default ((t) => $(t, "[role=switch]").click()) satisfies Look;
