import assert from "node:assert/strict";
import { box, key, mid } from "../../../scripts/help.mjs";

export const check = async (p) => {
  await p.evaluate(() => document.querySelector("button").addEventListener("click", () => (window.pressed = true)));
  await key(p, "button", "Enter");
  assert.ok(await p.evaluate(() => window.pressed));
};

export const pose = async (p) => { const b = await box(p, ".fg-ferro"); await p.mouse.move(b.x, b.y - 40); await p.mouse.move(b.x + b.width * 0.62, b.y - 12, { steps: 6 }); await p.waitForTimeout(900); };

export const scene = async (p, s) => { const b = await mid(p, "button"); await p.mouse.move(b.x + 30, b.t - 70); await p.mouse.move(b.x + 30, b.t - 14, { steps: 4 }); await s(450); await p.mouse.move(b.l + b.width + 14, b.y, { steps: 5 }); await s(450); await p.mouse.move(b.x - 40, b.y + 4, { steps: 5 }); await s(450); await p.mouse.down(); await s(120); await p.mouse.up(); await s(90); await s(150); await p.mouse.move(b.x, 420); await s(120); };
