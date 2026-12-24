import { $, trace, type Look } from "@/site/moves";

export default ((t, live) => trace($(t, ".fg-harp"), live, 1700, (u) => [0.04 + 0.86 * u, 0.5])) satisfies Look;
