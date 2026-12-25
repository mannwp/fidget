import assert from "node:assert/strict";
import { attr, eventually, key } from "../../../scripts/help.mjs";

const look = (p) => p.evaluate(() => document.querySelector(".fg-reel canvas").toDataURL());
const heard = (p) => p.evaluate(() => { const a = document.querySelector("audio"); return { paused: a.paused, at: a.currentTime }; });

export const check = async (p) => {
  await eventually(async () => assert.equal(await attr(p, "[type=range]", "aria-valuetext"), "0 seconds of 24 seconds"));
  await p.waitForTimeout(300);
  const full = await look(p);
  await key(p, "[type=range]", "ArrowRight");
  await key(p, "[type=range]", "ArrowRight");
  await eventually(async () => assert.equal(await attr(p, "[type=range]", "aria-valuetext"), "10 seconds of 24 seconds"));
  await eventually(async () => assert.notEqual(await look(p), full, "the tape has moved across"));
  await key(p, "button", "Space");
  await eventually(async () => assert.ok((await heard(p)).at > 10.3, "it plays"));
  assert.equal(await attr(p, "button", "aria-label"), "Pause");
  await key(p, "button", "Space");
  await eventually(async () => assert.equal(await attr(p, "button", "aria-label"), "Play"));
  assert.ok((await heard(p)).paused);
  // Nothing turns once it has stopped.
  await p.waitForTimeout(1200);
  const still = await look(p);
  await p.waitForTimeout(300);
  assert.equal(await look(p), still, "the reels come to rest");
};

export const pose = async (p) => { await p.locator("input").evaluate((el) => { document.querySelector("audio").currentTime = 8; }); await p.waitForTimeout(1500); };

export const scene = async (p, s) => {
  await p.click("button"); await s(400); await s(150); await s(150); await p.click("button"); await s(300);
  const b = await p.locator("input").boundingBox();
  await p.mouse.click(b.x + b.width * 0.55, b.y + 14); await s(40); await s(100); await s(1400);
  await p.mouse.click(b.x + b.width - 9, b.y + 14); await s(1500);
};
