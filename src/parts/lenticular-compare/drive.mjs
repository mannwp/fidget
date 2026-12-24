import assert from "node:assert/strict";
import { attr, key, mid } from "../../../scripts/help.mjs";

export const check = async (p) => {
  await key(p, "[type=range]", "End");
  assert.match(await attr(p, "[type=range]", "aria-valuetext"), /night/);
};

export const pose = async (p) => { await p.locator("input").fill("52"); await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(900); };

export const scene = async (p, s) => { const b = await mid(p, "input"); const drag = async (f) => p.mouse.move(b.l + b.width * f, b.y, { steps: 5 }); await drag(0.3); await p.mouse.down(); await drag(0.42); await s(400); await drag(0.52); await s(400); await drag(0.65); await s(400); await drag(0.95); await s(500); await p.mouse.up(); };
