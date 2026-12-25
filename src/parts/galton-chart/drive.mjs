import assert from "node:assert/strict";
import { attr, box, key } from "../../../scripts/help.mjs";

const input = ".fg-galton [type=range]";
export const check = async (p) => {
  assert.match(await p.innerText(".fg-galton output"), /^2,334/);
  await key(p, input, "ArrowRight");
  assert.equal(await attr(p, input, "aria-valuetext"), "15: 142");
  assert.match(await p.innerText(".fg-galton output"), /^142\s+6%/);
  await p.evaluate(() => document.activeElement.blur());
  assert.match(await p.innerText(".fg-galton output"), /^2,334/);
};

// The balls start to fall when the page opens, so this only waits for the middle of it.
export const pose = (p) => p.waitForTimeout(2050);

export const scene = async (p, s) => {
  await p.reload(); await s(500); await s(500); await s(700); await s(1200); await s(1500);
  const b = await box(p, ".fg-galton");
  await p.mouse.move(b.x + b.width * 0.4, b.y + 240); await s(150);
};
