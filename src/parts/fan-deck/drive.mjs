import assert from "node:assert/strict";
import { eventually } from "../../../scripts/help.mjs";

const wide = (p) => p.evaluate(() => { const b = [...document.querySelectorAll(".fg-fan label")].map((el) => el.getBoundingClientRect()); return Math.max(...b.map((r) => r.right)) - Math.min(...b.map((r) => r.left)); });
export const check = async (p) => {
  const shut = await wide(p);
  await p.keyboard.press("Tab");
  await eventually(async () => assert.ok(await wide(p) > shut + 80, "opens for the keyboard"));
  await p.keyboard.press("ArrowRight");
  assert.equal(await p.innerText(".fg-fan output"), "Blue hour");
  assert.equal(await p.evaluate(() => document.querySelector(".fg-fan :checked").value), "Blue hour");
  await p.evaluate(() => document.activeElement.blur());
  await eventually(async () => assert.ok(await wide(p) < shut + 8, "closes again"));
};

export const pose = async (p) => { await p.hover(".fg-fan-top[data-on]"); await p.waitForTimeout(1300); };

export const scene = async (p, s) => {
  await p.hover(".fg-fan-top[data-on]"); await s(30); await s(50); await s(900);
  const b = await p.locator(".fg-fan i").nth(1).boundingBox();
  await p.mouse.move(b.x + 20, b.y + 20, { steps: 8 }); await s(300); await p.mouse.down(); await p.mouse.up(); await s(500);
  await p.mouse.move(5, 5); await s(80); await s(900);
};
