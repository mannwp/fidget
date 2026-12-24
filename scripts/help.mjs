// Shared by scripts and by the drive.mjs of every part. `p` is always a Playwright page.
import assert from "node:assert/strict";

/** Tries again until it stops throwing. */
export const eventually = async (fn, ms = 4500) => {
  for (const end = Date.now() + ms; ; await new Promise((r) => setTimeout(r, 60)))
    try { return await fn(); } catch (e) { if (Date.now() > end) throw e; }
};
export const attr = (p, sel, name) => p.locator(sel).first().getAttribute(name);
export const key = (p, sel, k) => p.locator(sel).first().press(k);

export const box = (p, sel) => p.locator(sel).first().boundingBox();
/** The box of an element with its centre at x, y and its corner at l, t. */
export const mid = async (p, sel) => { const b = await p.locator(sel).first().boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, width: b.width, height: b.height, l: b.x, t: b.y }; };

/** Every canvas on show has exactly as many pixels as the box it is shown in. */
export const sharp = (p, within = "") => eventually(async () => {
  const off = await p.evaluate((q) => [...document.querySelectorAll(`${q} canvas`)].map((c) => [c.width, c.height, c.offsetWidth * devicePixelRatio, c.offsetHeight * devicePixelRatio]).filter(([w, h, W, H]) => W && H && (Math.abs(w - W) > 1 || Math.abs(h - H) > 1)), within);
  assert.deepEqual(off, [], "canvas pixels, then the box they are stretched over");
});
