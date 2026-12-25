import { say, wait, type Look } from "@/site/moves";

export default (async (t, live) => {
  say(t, "Dogs");
  await wait(2000);
  if (live()) say(t, "Dogs");
}) satisfies Look;
