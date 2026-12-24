import { $, wait, type Look } from "@/site/moves";

export default (async (t, live) => {
  $(t, "button").click();
  await wait(3200);
  if (live()) $(t, "button").click();
}) satisfies Look;
