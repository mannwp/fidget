import { trace, type Look } from "@/site/moves";

export default (async (t, live) => {
  const links = [...t.querySelectorAll("a")];
  for (const i of [2, 3, 0]) if (live()) await trace(links[i], live, 750, () => [0.4, 0.5]);
}) satisfies Look;
