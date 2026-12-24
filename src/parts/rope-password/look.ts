import { $, put, wait, type Look } from "@/site/moves";

export default (async (t, live) => {
  const word = "tin boat, long lake";
  for (let i = 1; i <= word.length && live(); i++) {
    put($(t, "input"), word.slice(0, i));
    await wait(95);
  }
}) satisfies Look;
