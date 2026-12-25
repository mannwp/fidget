import { $, trace, type Look } from "@/site/moves";

/** A quick scrawl: loops that get flatter, then a long tail. */
const pen = (t: number): [number, number] => {
  const u = Math.min(1, t / 0.75);
  if (t > 0.75) return [0.62 + (t - 0.75) * 0.9, 0.66 - (t - 0.75) * 0.5 + Math.sin((t - 0.75) * 14) * 0.05];
  return [0.16 + 0.46 * u + 0.035 * Math.sin(u * 31), 0.52 + (0.3 - 0.16 * u) * Math.cos(u * 31 + 1) * (0.75 + 0.25 * Math.sin(u * 9)) + 0.12 * u];
};

export default (async (t, live) => {
  const pad = $(t, ".fg-sign-pad");
  const send = (type: string, at: number) => {
    const b = pad.getBoundingClientRect();
    const [x, y] = pen(at);
    pad.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: "mouse", pointerId: 1, clientX: b.left + b.width * x, clientY: b.top + b.height * y }));
  };
  send("pointerdown", 0);
  await trace(pad, live, 2100, pen, true);
  send("pointerup", 1);
}) satisfies Look;
