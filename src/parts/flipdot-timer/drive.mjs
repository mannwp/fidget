import assert from "node:assert/strict";
import { eventually, key } from "../../../scripts/help.mjs";

const left = async (p) => +(await p.textContent("[role=timer] .fg-dots-text")).slice(-2);
const lit = (p) => p.evaluate(() => { const c = document.querySelector(".fg-dots canvas"), d = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += d[i] > 150; return n / (c.width * c.height); });

export const check = async (p) => {
  await eventually(async () => assert.ok((await lit(p)) > 0.05, "the digits are drawn"));
  // A page that was held up still shows the right time afterwards.
  const from = await left(p);
  await p.evaluate(() => { for (const end = Date.now() + 3100; Date.now() < end; ); });
  await eventually(async () => assert.ok((await left(p)) <= from - 3, "it counts from a moment"), 500);
  assert.ok(await p.isDisabled("button"));
  assert.equal(await p.textContent("[role=status]"), "");
  await eventually(async () => assert.equal(await p.textContent("[role=status]"), "You can ask for a new code"), 15000);
  assert.equal(await left(p), 0);
  await key(p, "button", "Enter");
  await eventually(async () => assert.ok((await left(p)) > 12, "starts again"));
};

export const pose = async (p) => { const at = await left(p); await eventually(async () => assert.notEqual(await left(p), at)); await p.waitForTimeout(110); };

export const scene = async (p, s) => {
  await s(500);
  const at = await left(p);
  await eventually(async () => assert.notEqual(await left(p), at));
  await s(20); await s(20); await s(20); await s(20); await s(300);
  await p.waitForSelector("button:enabled", { timeout: 20000 });
  await s(60); await s(400);
  await p.click("button"); await s(60); await s(60); await s(60);
};
