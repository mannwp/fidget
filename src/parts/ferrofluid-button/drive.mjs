import assert from "node:assert/strict";
import { box, eventually, key, mid } from "../../../scripts/help.mjs";

export const check = async (p) => {
  await p.evaluate(() => document.querySelector("button").addEventListener("click", () => (window.pressed = true)));
  await key(p, "button", "Enter");
  assert.ok(await p.evaluate(() => window.pressed));
  // On a zoomed page the spikes still rise to the pointer, here over the left half.
  await p.evaluate(() => (document.querySelector(".fg-ferro").parentElement.style.zoom = 2));
  await eventually(async () => {
    const b = await box(p, ".fg-ferro");
    for (const x of [0.38, 0.36, 0.35]) await p.mouse.move(b.x + b.width * x, b.y - 8);
    await p.waitForTimeout(200);
    const [left, right] = await p.evaluate(() => {
      const c = document.querySelector(".fg-ferro canvas"), B = document.querySelector(".fg-ferro").getBoundingClientRect(), C = c.getBoundingClientRect();
      const copy = Object.assign(document.createElement("canvas"), { width: c.width, height: c.height }).getContext("2d", { willReadFrequently: true });
      copy.drawImage(c, 0, 0);
      const tall = Math.floor(((B.top - C.top) / C.height) * c.height) - 4, half = c.width >> 1;
      return [0, half].map((x) => copy.getImageData(x, 0, half, tall).data.reduce((sum, v, i) => (i % 4 === 3 ? sum + v : sum), 0));
    });
    assert.ok(left > right * 1.5, `ink above the button: ${left} on the left, ${right} on the right`);
  });
};

export const pose = async (p) => { const b = await box(p, ".fg-ferro"); await p.mouse.move(b.x, b.y - 40); await p.mouse.move(b.x + b.width * 0.62, b.y - 12, { steps: 6 }); await p.waitForTimeout(900); };

export const scene = async (p, s) => { const b = await mid(p, "button"); await p.mouse.move(b.x + 30, b.t - 70); await p.mouse.move(b.x + 30, b.t - 14, { steps: 4 }); await s(450); await p.mouse.move(b.l + b.width + 14, b.y, { steps: 5 }); await s(450); await p.mouse.move(b.x - 40, b.y + 4, { steps: 5 }); await s(450); await p.mouse.down(); await s(120); await p.mouse.up(); await s(90); await s(150); await p.mouse.move(b.x, 420); await s(120); };
