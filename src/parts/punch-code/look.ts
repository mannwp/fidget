import { $, put, wait, type Look } from "@/site/moves";

export default (async (t, live) => {
  for (let i = 1; i <= 6 && live(); i++) {
    put($(t, "input"), "408169".slice(0, i));
    await wait(260);
  }
}) satisfies Look;
