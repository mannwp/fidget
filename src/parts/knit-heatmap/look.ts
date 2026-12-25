import { $, trace, type Look } from "@/site/moves";

export default ((t, live) => trace($(t, ".fg-knit-cloth"), live, 2200, (u) => [0.1 + 0.75 * u, 0.55 + 0.25 * Math.sin(u * 7)])) satisfies Look;
