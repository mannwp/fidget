import assert from "node:assert/strict";
import { attr, eventually, key, mid } from "../../../scripts/help.mjs";

const lens = (p) => p.locator(".fg-loupe-lens").evaluate((el) => { const b = el.getBoundingClientRect(); return { on: getComputedStyle(el).display !== "none", x: b.x }; });

export const check = async (p) => {
  await key(p, ".fg-loupe button", "Enter");
  assert.equal(await attr(p, ".fg-loupe button", "aria-pressed"), "true");
  await eventually(async () => assert.ok((await lens(p)).on));
  const from = (await lens(p)).x;
  await key(p, ".fg-loupe button", "ArrowRight");
  await eventually(async () => assert.ok((await lens(p)).x > from + 15, "the arrows move it"));
  await key(p, ".fg-loupe button", "Escape");
  await eventually(async () => assert.ok(!(await lens(p)).on));
  // A mouse needs no click, and takes the glass away with it.
  const b = await mid(p, ".fg-loupe");
  await p.mouse.move(b.x, b.y, { steps: 3 });
  await eventually(async () => assert.ok((await lens(p)).on));
  await p.mouse.move(2, 2);
  await eventually(async () => assert.ok(!(await lens(p)).on));
};

export const pose = async (p) => { const b = await mid(p, ".fg-loupe"); await p.mouse.move(b.x + 8, b.y, { steps: 4 }); await p.waitForTimeout(700); };

export const scene = async (p, s) => {
  const b = await mid(p, ".fg-loupe"), to = (x, y, o) => p.mouse.move(b.l + b.width * x, b.t + b.height * y, o);
  await to(0.4, 0.5, { steps: 3 }); await s(40); await s(60); await s(500);
  await to(0.7, 0.35, { steps: 12 }); await s(200);
  await to(0.98, 0.95, { steps: 12 }); await s(200);
  await p.mouse.move(2, 2); await s(60); await s(400);
};
