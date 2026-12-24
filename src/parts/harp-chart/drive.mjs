import assert from "node:assert/strict";
import { attr, box, key, mid } from "../../../scripts/help.mjs";

export const check = async (p) => {
  await key(p, "[type=range]", "ArrowLeft");
  assert.equal(await attr(p, "[type=range]", "aria-valuetext"), "Jul: 5,410");
  assert.equal(await p.innerText("output"), "5,410");
};

export const pose = async (p) => { const b = await box(p, ".fg-harp"); await p.mouse.move(b.x + 40, b.y + 90); await p.mouse.move(b.x + b.width * 0.6, b.y + 90, { steps: 12 }); await p.waitForTimeout(60); };

export const scene = async (p, s) => { const b = await mid(p, ".fg-harp"); await p.mouse.move(b.l + 60, b.y + 30); await p.mouse.move(b.l + 300, b.y + 20, { steps: 14 }); await s(20); await s(60); await s(400); await p.mouse.move(b.l + 480, b.y, { steps: 6 }); await s(30); await p.mouse.move(5, 5); await s(200); };
