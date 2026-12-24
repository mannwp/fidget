import assert from "node:assert/strict";
import { attr, eventually } from "../../../scripts/help.mjs";

export const check = async (p) => {
  // Redrawing the whole pane while it melted once crashed graphics drivers. This demo runs to 100 and back to 0.
  const worst = await p.evaluate(async () => {
    const { stroke } = CanvasRenderingContext2D.prototype;
    let [n, most, low, last] = [0, 0, false, 0];
    CanvasRenderingContext2D.prototype.stroke = function (...a) { n++; return stroke.apply(this, a); };
    for (const end = performance.now() + 16000; performance.now() < end && !low; ) {
      const was = +document.querySelector("[role=progressbar]").ariaValueNow;
      n = 0;
      await new Promise(requestAnimationFrame);
      if (was < last - 50) { for (let i = 0; i < 40; i++) { most = Math.max(most, n); n = 0; await new Promise(requestAnimationFrame); } low = true; }
      last = Math.max(last, was);
    }
    return { most, low };
  });
  assert.ok(worst.low, "never melted");
  if (!(await p.evaluate(() => matchMedia("(prefers-reduced-motion:reduce)").matches))) assert.ok(worst.most < 1500, `${worst.most} strokes in a frame`);
  await eventually(async () => assert.ok(+(await attr(p, "[role=progressbar]", "aria-valuenow")) > 34));
};

export const pose = async (p) => { await p.waitForTimeout(3600); };

export const scene = async (p, s) => { for (let i = 0; i < 5; i++) await s(1300); };
