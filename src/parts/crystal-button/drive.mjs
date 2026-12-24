import assert from "node:assert/strict";
import { box, eventually, mid } from "../../../scripts/help.mjs";

export const check = async (p) => {
  const button = p.locator("button").first();
  await button.focus();
  await p.keyboard.down("Space");
  await p.waitForTimeout(250);
  await p.keyboard.up("Space");
  await p.waitForTimeout(150);
  assert.match(await button.innerText(), /Hold to delete/, "a short press must not confirm");
  await p.keyboard.down("Space");
  await eventually(async () => assert.match(await p.locator("body").innerText(), /Workspace deleted/));
  await p.keyboard.up("Space");
};

export const pose = async (p) => { const b = await box(p, "button"); await p.mouse.move(b.x + b.width * 0.66, b.y + 20); await p.mouse.down(); await p.waitForTimeout(900); };

export const scene = async (p, s) => { const b = await mid(p, "button"); await p.mouse.move(b.l + 30, b.y); await p.mouse.move(b.l + 150, b.y - 8, { steps: 12 }); await s(120); await p.mouse.down(); await s(350); await s(450); await s(450); await s(450); await p.mouse.up(); await p.mouse.move(b.x, 420); await s(700); await s(2500); };
