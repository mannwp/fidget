import assert from "node:assert/strict";
import { attr, eventually, key } from "../../../scripts/help.mjs";

const on = (p, text) => eventually(async () => assert.match(await p.evaluate(() => document.activeElement.textContent), new RegExp(`^${text}`)));

export const check = async (p) => {
  await key(p, "[aria-haspopup]", "Enter");
  await on(p, "Rename");
  await p.keyboard.press("ArrowUp");
  await on(p, "Archive");
  await p.keyboard.press("d");
  await on(p, "Duplicate");
  await p.keyboard.press("Escape");
  await eventually(async () => assert.equal(await attr(p, "[aria-haspopup]", "aria-expanded"), "false"));
  await on(p, "Drawing");
  await p.keyboard.press("ArrowDown");
  await p.keyboard.press("End");
  await p.keyboard.press("Enter");
  await eventually(async () => assert.equal(await p.textContent("[role=status]"), "You picked Archive"));
  // A second press of the button closes it and does not open it again.
  await p.click("[aria-haspopup]");
  await p.click("[aria-haspopup]");
  await p.waitForTimeout(250);
  assert.ok(!(await p.isVisible("[role=menu]")), "the button closes the menu");
};

export const pose = async (p) => { await p.click("[aria-haspopup]"); await p.hover("text=Duplicate"); await p.waitForTimeout(900); };

export const scene = async (p, s) => {
  await p.click("[aria-haspopup]"); await s(50); await s(500);
  await p.hover("text=Move to"); await s(50); await s(50); await s(60); await s(500);
  await p.hover("text=Archive"); await s(500);
  await p.click("text=Archive"); await s(60); await s(400);
};
