import { $, trace, type Look } from "@/site/moves";

export default ((t, live) => trace($(t, ".fg-ferro"), live, 3000, (u) => [0.5 - 0.62 * Math.cos(u * 5), 0.5 - 1.0 * Math.sin(u * 5)])) satisfies Look;
