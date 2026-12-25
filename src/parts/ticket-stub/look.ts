import { $, trace, type Look } from "@/site/moves";

/** Pulls it a little way and lets go, so nothing is used. */
export default (async (t, live) => {
  const stub = $(t, ".fg-stub button");
  const b = stub.getBoundingClientRect();
  const send = (type: string) => stub.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: "mouse", pointerId: 1, clientX: b.left + b.width / 2, clientY: b.top + b.height / 2 }));
  send("pointerdown");
  await trace(stub, live, 1100, (u) => [0.5 + 0.44 * u * u * (3 - 2 * u), 0.5], true);
  send("pointerup");
}) satisfies Look;
