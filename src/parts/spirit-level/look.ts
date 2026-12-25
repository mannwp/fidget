import { say, wait, type Look } from "@/site/moves";

export default (async (t, live) => {
  say(t, "Log 3 hours");
  await wait(2200);
  if (live()) say(t, "Take 3 off");
}) satisfies Look;
