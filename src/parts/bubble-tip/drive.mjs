import assert from "node:assert/strict";
import { eventually } from "../../../scripts/help.mjs";

const up = (p, n) => eventually(async () => assert.equal(await p.locator(".fg-bubble-tip:popover-open").count(), n));
export const check = async (p) => {
  await p.keyboard.press("Tab");
  await up(p, 1);
  assert.equal(await p.evaluate(() => document.getElementById(document.activeElement.getAttribute("aria-describedby")).textContent), "Saves a copy to this device");
  await p.keyboard.press("Escape");
  await up(p, 0);
  await p.keyboard.press("Tab");
  await up(p, 1);
  await p.evaluate(() => document.activeElement.blur());
  await up(p, 0);
  // The pointer can go onto the tip without losing it.
  await p.hover("text=Export");
  await up(p, 1);
  const b = await p.locator(".fg-bubble-tip:popover-open").boundingBox();
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 5 });
  await p.waitForTimeout(400);
  await up(p, 1);
  // The empty corner of its box is not the bubble.
  await p.mouse.move(b.x + 5, b.y + 5);
  await up(p, 0);
};

export const pose = async (p) => { await p.hover("text=Export"); await p.waitForTimeout(1300); };

export const scene = async (p, s) => {
  await p.hover("text=Export"); await s(300); await s(60); await s(400); await s(1500); await s(3500);
  await p.mouse.move(5, 5); await s(30); await s(20); await s(300);
};
