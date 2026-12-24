import assert from "node:assert/strict";
import { attr, eventually, key } from "../../../scripts/help.mjs";

const is = (p, state, said) => eventually(async () => assert.deepEqual([await attr(p, ".fg-fuse", "data-state"), await p.textContent("[role=status]")], [state, said]));

export const check = async (p) => {
  assert.match(await p.textContent("[role=alert]"), /did not load/);
  // The line that stands in for the fuse takes the same room, so nothing jumps when the fuse is drawn.
  await eventually(async () => assert.notEqual(await attr(p, ".fg-fuse", "data-live"), null));
  const tall = () => p.evaluate(() => document.querySelector(".fg-fuse").offsetHeight);
  const drawn = await tall();
  await p.evaluate(() => document.querySelector(".fg-fuse").removeAttribute("data-live"));
  assert.equal(await tall(), drawn);
  await key(p, "button", "Enter");
  await is(p, "trying", "Trying");
  await p.keyboard.press("Enter");
  await is(p, "blown", "Still not working");
  assert.ok(await p.evaluate(() => document.activeElement.matches("button")), "the focus stays on the button");
  await p.keyboard.press("Enter");
  await is(p, "whole", "");
  assert.match(await p.textContent("[role=alert]"), /^Working again/);
  assert.equal(await p.evaluate(() => document.activeElement.textContent), "Working again", "the focus moves on when the button goes");
};

export const pose = async (p) => { await p.waitForTimeout(1500); };

export const scene = async (p, s) => {
  await p.reload(); await s(150); await s(130); await s(60); await s(90); await s(1200);
  await p.click("button"); await s(250); await s(900);
  await s(700); await s(150); await s(700);
  await p.click("button"); await s(1300); await s(1600);
};
