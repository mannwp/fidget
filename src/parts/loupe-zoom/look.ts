import { $, trace, type Look } from "@/site/moves";

export default ((t, live) => trace($(t, ".fg-loupe button"), live, 2600, (u) => [0.28 + 0.44 * u, 0.5 - 0.08 * Math.sin(u * 3.1)])) satisfies Look;
