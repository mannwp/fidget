import assert from "node:assert/strict";
import { attr, eventually, key, mid } from "../../../scripts/help.mjs";

const reads = (p, low, high) => eventually(async () => assert.deepEqual(await p.locator("input").evaluateAll((all) => all.map((i) => +i.value)), [low, high]));

export const check = async (p) => {
  await key(p, "[aria-label=Lowest]", "ArrowRight");
  await reads(p, 100, 260);
  assert.equal(await attr(p, "[aria-label=Lowest]", "aria-valuetext"), "€100");
  // The ends meet and never cross.
  await key(p, "[aria-label=Lowest]", "End");
  await reads(p, 260, 260);
  // From there a drag to the right has to take the high end, and one to the left the low end.
  await p.waitForTimeout(500);
  const b = await mid(p, ".fg-stress-bed");
  const at = await mid(p, "[aria-label=Lowest]");
  for (const by of [60, -60]) {
    await p.mouse.move(at.x + 16, b.y);
    await p.mouse.down();
    await p.mouse.move(at.x + 16 + by, b.y, { steps: 5 });
    await p.mouse.up();
    if (by > 0) await eventually(async () => assert.ok((await p.locator("input").nth(1).inputValue()) > 290));
    await key(p, "[aria-label=Highest]", "Home");
    if (by > 0) await reads(p, 260, 260);
  }
  await eventually(async () => assert.ok((await p.locator("input").nth(0).inputValue()) < 230));
};

export const pose = async (p) => { await p.locator("input").nth(1).fill("200"); await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(700); };

export const scene = async (p, s) => {
  const b = await mid(p, ".fg-stress-bed"), a = await mid(p, "[aria-label=Highest]");
  await p.mouse.move(a.x, a.y); await p.mouse.down();
  await p.mouse.move(b.l + b.width * 0.5, a.y, { steps: 8 }); await s(30); await s(400);
  await p.mouse.move(b.l + b.width * 0.2, a.y, { steps: 8 }); await s(400);
  await p.mouse.move(b.l + b.width, a.y, { steps: 8 }); await s(400); await p.mouse.up();
  const l = await mid(p, "[aria-label=Lowest]");
  await p.mouse.move(l.x, l.y); await p.mouse.down(); await p.mouse.move(b.l, l.y, { steps: 8 }); await p.mouse.up(); await s(500);
  await p.keyboard.press("ArrowRight"); await s(400);
};
