import assert from "node:assert/strict";
import { eventually, key } from "../../../scripts/help.mjs";

export const check = async (p) => {
  await p.evaluate(() => {
    globalThis.widths = new Set();
    const m = document.querySelector(".fg-iron-magnet");
    new MutationObserver(() => globalThis.widths.add(m.style.width)).observe(m, { attributes: true });
  });
  await key(p, "input[value=year]", "ArrowRight");
  assert.ok(await p.isChecked("input[value=life]"));
  // The magnet ends as wide as the option it is under, and under reduced motion takes one step to get there.
  await eventually(async () => assert.ok(Math.abs(await p.evaluate(() => parseFloat(document.querySelector(".fg-iron-magnet").style.width) - document.querySelector(".fg-iron label:has(:checked)").offsetWidth)) < 0.5));
  if (await p.evaluate(() => matchMedia("(prefers-reduced-motion:reduce)").matches)) assert.ok((await p.evaluate(() => globalThis.widths.size)) <= 2, "the magnet changes its width at once");
};

export const pose = async (p) => { await p.click("text=Lifetime"); await p.waitForTimeout(130); };

export const scene = async (p, s) => { await p.click("text=Lifetime"); await s(90); await s(150); await s(900); await p.click("text=Monthly"); await s(120); await s(900); };
