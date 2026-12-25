import assert from "node:assert/strict";
import { eventually, mid } from "../../../scripts/help.mjs";

/** Points at the middle of the deck. */
const reach = async (p) => { const b = await mid(p, ".fg-fan b"); await p.mouse.move(b.x, b.y - 120); };
const wide = (p) => p.evaluate(() => { const b = [...document.querySelectorAll(".fg-fan label")].map((el) => el.getBoundingClientRect()); return Math.max(...b.map((r) => r.right)) - Math.min(...b.map((r) => r.left)); });
export const check = async (p) => {
  const shut = await wide(p);
  await p.keyboard.press("Tab");
  await eventually(async () => assert.ok(await wide(p) > shut + 80, "opens for the keyboard"));
  await p.keyboard.press("ArrowRight");
  assert.equal(await p.innerText(".fg-fan output"), "Blue hour");
  assert.equal(await p.evaluate(() => document.querySelector(".fg-fan :checked").value), "Blue hour");
  // The deck is cut after the chosen strip, and the strips never change places.
  await eventually(async () => {
    const turns = await p.evaluate(() => [...document.querySelectorAll(".fg-fan label")].map((el) => +el.style.transform.match(/rotate\((.+?)deg/)[1]));
    const gaps = turns.slice(1).map((t, i) => t - turns[i]);
    assert.ok(gaps.every((g, i) => g > 0 && (i === 6 ? g > 24 : g < 16)), `cut after Blue hour: ${gaps}`);
  });
  await p.evaluate(() => document.activeElement.blur());
  await eventually(async () => assert.ok(await wide(p) < shut + 8, "closes again"));
};

export const pose = async (p) => { await reach(p); await p.waitForTimeout(1300); };

export const scene = async (p, s) => {
  await reach(p); await s(30); await s(50); await s(900);
  // The part of the second strip that shows, measured from the rivet.
  const b = await mid(p, ".fg-fan b");
  await p.mouse.move(b.x - 133, b.y - 137, { steps: 8 }); await s(300); await p.mouse.down(); await p.mouse.up(); for (const ms of [20, 20, 20, 30, 40, 60, 80, 500]) await s(ms);
  await p.mouse.move(5, 5); await s(80); await s(900);
};
