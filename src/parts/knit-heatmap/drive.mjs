import assert from "node:assert/strict";
import { attr, box, eventually, key } from "../../../scripts/help.mjs";

const input = ".fg-knit [type=range]";
export const check = async (p) => {
  await key(p, input, "Home");
  assert.match(await attr(p, input, "aria-valuetext"), /^Mon,? 5 Jan: /);
  await key(p, input, "ArrowRight");
  assert.match(await p.innerText(".fg-knit p"), /^Tue,? 6 Jan: /);
  await p.evaluate(() => document.activeElement.blur());
  await eventually(async () => assert.equal(await p.innerText(".fg-knit p"), "Piano practice"));
  // The corner under the pointer is the last day of the first week.
  const b = await box(p, ".fg-knit-cloth");
  await p.mouse.move(b.x + 24, b.y + b.height - 26);
  await eventually(async () => assert.match(await p.innerText(".fg-knit p"), /^Sun,? 11 Jan: /));
};

export const pose = async (p) => { const b = await box(p, ".fg-knit-cloth"); await p.mouse.move(b.x + b.width * 0.55, b.y + b.height * 0.55); await p.waitForTimeout(900); };

export const scene = async (p, s) => {
  const b = await box(p, ".fg-knit-cloth");
  await p.mouse.move(b.x + b.width * 0.3, b.y + b.height * 0.5); await s(60); await s(700);
  await p.mouse.move(b.x + b.width * 0.7, b.y + b.height * 0.7, { steps: 8 }); await s(30); await s(700);
  await p.mouse.move(5, 5); await s(500);
};
