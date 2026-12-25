import { $, wait, type Look } from "@/site/moves";

export default (async (t, live) => {
  for (let i = 0; i < 3 && live(); i++) {
    $(t, "[aria-label='Next page']").click();
    await wait(620);
  }
}) satisfies Look;
