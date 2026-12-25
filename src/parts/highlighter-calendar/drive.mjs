import assert from "node:assert/strict";
import { eventually, key, sharp } from "../../../scripts/help.mjs";

export const check = async (p) => {
  // It keeps its width in a page that does not count padding as part of it.
  await p.addStyleTag({ content: "*{box-sizing:content-box}" });
  assert.equal((await p.locator(".fg-high").boundingBox()).width, 352);
  await p.evaluate(() => document.head.lastElementChild.remove());
  // In high contrast the ink keeps its own colour, or it would cover the dates.
  await p.emulateMedia({ forcedColors: "active" });
  assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector(".fg-high-days canvas")).color), "rgb(255, 230, 0)");
  await p.emulateMedia({ forcedColors: null });
  await key(p, "[aria-label*='11 March'], [aria-label*='March 11']", "Enter");
  const on = (day) => eventually(async () => assert.match(await p.evaluate(() => document.activeElement.ariaLabel ?? ""), new RegExp(`\\b${day}\\b`)));
  await p.keyboard.press("ArrowDown");
  await on(18);
  await p.keyboard.press("ArrowRight");
  await on(19);
  await p.keyboard.press("Enter");
  await eventually(async () => assert.equal(await p.locator("[aria-pressed=true]").count(), 9));
  await key(p, "[aria-label='Next month']", "Enter");
  await eventually(async () => assert.match(await p.innerText("header strong"), /April 2027/));
  // A range across months is inked on every one of its days in both months, whichever end is picked first.
  const go = (name) => p.click(`[aria-label='${name} month']`);
  const pick = (n) => p.locator(".fg-high-days button").nth(n - 1).click();
  const inked = (from, to) => eventually(async () => {
    const got = await p.evaluate(() => {
      const c = document.querySelector("canvas");
      const [g, box, k] = [c.getContext("2d"), c.getBoundingClientRect(), c.width / c.offsetWidth];
      const ink = (r, x) => g.getImageData((r.left + r.width * x - box.left) * k, (r.top + r.height / 2 - box.top) * k, 1, 1).data[3] > 100;
      return [...document.querySelectorAll(".fg-high-days button")].map((b, i) => [i + 1, b.getBoundingClientRect()]).filter(([, r]) => ink(r, 0.25) && ink(r, 0.5) && ink(r, 0.75)).map(([n]) => n);
    });
    assert.deepEqual(got, Array.from({ length: to - from + 1 }, (_, i) => from + i));
  });
  for (const flip of [false, true]) {
    if (flip) { await pick(10); await go("Previous"); await pick(24); await inked(24, 31); await go("Next"); await inked(1, 10); }
    else { await go("Previous"); await pick(24); await go("Next"); await pick(10); await inked(1, 10); await go("Previous"); await inked(24, 31); await go("Next"); }
  }
  // May needs a sixth row.
  await key(p, "[aria-label='Next month']", "Enter");
  await eventually(async () => assert.match(await p.innerText("header strong"), /May 2027/));
  await sharp(p);
};

export const pose = async (p) => { await p.waitForTimeout(600); };

export const scene = async (p, s) => { await p.click("button:text-is('9')"); await s(150); await p.hover("button:text-is('19')"); await s(120); await s(200); await p.click("button:text-is('26')"); await s(500); await s(200); };
