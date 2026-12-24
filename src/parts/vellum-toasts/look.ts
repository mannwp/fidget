import { say, wait, type Look } from "@/site/moves";

export default (async (t, live) => {
  say(t, "Send");
  await wait(1100);
  if (live()) say(t, "Invite");
}) satisfies Look;
