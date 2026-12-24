import { $, wait, type Look } from "@/site/moves";

export default (async (t, live) => {
  for (let i = 0; i < 3 && live(); i++) {
    $(t, "[aria-label^=More]").click();
    await wait(900);
  }
}) satisfies Look;
