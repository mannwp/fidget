import assert from "node:assert/strict";
import { attr, box, key } from "../../../scripts/help.mjs";

const input = ".fg-sundial [type=range]";
export const check = async (p) => {
  const says = async (words) => assert.deepEqual([await attr(p, input, "aria-valuetext"), await p.innerText(".fg-sundial output")], [words, words]);
  await key(p, input, "ArrowRight");
  await says("09:45");
  await key(p, input, "End");
  await says("18:00");
  await key(p, input, "ArrowRight");
  await says("18:00");
  // The shadow goes where the pointer is: straight up is noon, level with the foot is an end of the day.
  const b = await box(p, ".fg-sundial-face");
  await p.mouse.click(b.x + b.width / 2, b.y + 20);
  await says("12:00");
  await p.mouse.click(b.x + 12, b.y + b.height * 0.87);
  await says("06:00");
};

export const pose = async (p) => { await p.locator(input).fill("960"); await p.locator(input).blur(); await p.waitForTimeout(1200); };

export const scene = async (p, s) => {
  for (const m of ["360", "480", "720", "900", "1080"]) { await p.locator(input).fill(m); await s(1300); }
  const b = await box(p, ".fg-sundial-face");
  await p.mouse.move(b.x + b.width - 60, b.y + 120); await p.mouse.down(); await s(120); await p.mouse.move(b.x + 90, b.y + 60, { steps: 12 }); await s(30); await p.mouse.up(); await s(900);
};
