import { $, wait, type Look } from "@/site/moves";

export default (async (t, live) => {
  const deck = $(t, ".fg-fan");
  const send = (type: string) => deck.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: "mouse" }));
  send("pointerover");
  await wait(1500);
  if (live()) $(t, "[value=Marmalade]").click();
  await wait(1300);
  if (live()) send("pointerout");
}) satisfies Look;
