import assert from "node:assert/strict";
import { box, key } from "../../../scripts/help.mjs";

const input = ".fg-moire [type=range]";
export const check = async (p) => {
  const is = async (n) => assert.deepEqual([await p.inputValue(input), await p.innerText(".fg-moire b")], [n, n]);
  await key(p, input, "ArrowRight");
  await is("65");
  await key(p, input, "End");
  await is("100");
  // Straight up is halfway. Dragging on past the end stays at the end and does not jump to the other one.
  const b = await box(p, ".fg-moire"), r = b.width * 0.4;
  const to = (deg, o) => p.mouse.move(b.x + b.width / 2 + Math.sin(deg / 57.2958) * r, b.y + b.height / 2 - Math.cos(deg / 57.2958) * r, o);
  await to(0);
  await p.mouse.down();
  await is("50");
  // A second finger that comes and goes does not end the turn.
  await p.evaluate(() => document.querySelector(".fg-moire").dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 99 })));
  for (const deg of [40, 80, 120, 149, 175, 200]) await to(deg);
  await p.mouse.up();
  await is("100");
  await p.keyboard.press("ArrowLeft");
  await is("99");
};

export const pose = async (p) => { await p.locator(input).fill("70"); await p.locator(input).blur(); await p.waitForTimeout(900); };

export const scene = async (p, s) => {
  for (const v of ["0", "30", "100"]) { await p.locator(input).fill(v); await s(120); await s(900); }
  await p.locator(input).fill("50"); await s(900);
};
