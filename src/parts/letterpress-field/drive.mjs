import assert from "node:assert/strict";

export const check = async (p) => {
  await p.fill("input", "Ada");
  assert.equal(await p.locator(".fg-press-view").textContent(), "Ada");
  await p.fill("input", "");
  assert.equal(await p.locator(".fg-press-view").textContent(), "Your names");
};

export const scene = async (p, s) => { await p.mouse.move(120, 60); await p.focus("input"); await p.keyboard.press("End"); await p.keyboard.type(" Bell"); await s(40); await s(500); await p.mouse.move(520, 400); await s(600); await p.fill("input", ""); await s(200); };
