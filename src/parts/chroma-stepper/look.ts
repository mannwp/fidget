import { say, wait, type Look } from "@/site/moves";

export default (async (t, live) => {
  say(t, "Continue");
  await wait(2200);
  if (live()) say(t, "Continue");
}) satisfies Look;
