// Shared by scripts and by the drive.mjs of every part. `p` is always a Playwright page.
import assert from "node:assert/strict";
import { chromium } from "playwright";

/** Ends a script with one plain line. */
export const stop = (why) => { console.error(why); process.exit(1); };
/** The installed Chrome. */
export const chrome = (options) => chromium.launch({ channel: "chrome", ...options }).catch((e) => stop(/is not found/.test(e.message) ? "This needs Google Chrome, which is not installed: https://www.google.com/chrome/" : e.message));
/** The address of the running site. */
export const site = async () => {
  const base = process.env.BASE ?? "http://localhost:4321";
  await fetch(base).catch(() => stop(`Nothing answers at ${base}. Run \`pnpm dev\` in another terminal, or set BASE if it chose another port.`));
  return base;
};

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

/**
 * Clicks `sel` again and again, before it has finished moving, and gives the largest share of the drawing that came or
 * went in one frame. A part that starts over from a fixed place, not from what is on show, scores close to 1.
 */
export const jump = (p, sel, gaps) => p.evaluate(async ([q, waits]) => {
  const el = document.querySelector(q), c = el.querySelector("canvas") ?? el.parentElement.querySelector("canvas");
  const small = Object.assign(document.createElement("canvas"), { width: 60, height: 60 }).getContext("2d", { willReadFrequently: true });
  const ink = () => {
    small.clearRect(0, 0, 60, 60);
    small.drawImage(c, 0, 0, 60, 60);
    return small.getImageData(0, 0, 60, 60).data.reduce((sum, v, i) => (i % 4 === 3 ? sum + v : sum), 0);
  };
  const seen = [ink()];
  let on = true;
  const watch = () => { seen.push(ink()); if (on) requestAnimationFrame(watch); };
  requestAnimationFrame(watch);
  for (const ms of waits) { el.click(); await new Promise((r) => setTimeout(r, ms)); }
  on = false;
  return Math.max(...seen.slice(1).map((v, i) => Math.abs(v - seen[i]))) / (Math.max(...seen) - Math.min(...seen));
}, [sel, gaps]);
