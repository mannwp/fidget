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
  // In a window that gets low while it is open, the menu stays by its button and all of it can be reached.
  await p.keyboard.press("ArrowDown");
  const boxes = () => p.evaluate(() => ["[aria-haspopup]", "[role=menu]"].map((q) => document.querySelector(q)).map((el) => ({ top: el.getBoundingClientRect().top, tall: el.offsetHeight })));
  await p.setViewportSize({ width: 1000, height: 640 });
  await eventually(async () => { const [b, m] = await boxes(); assert.ok(Math.abs(m.top - b.top - b.tall - 8) < 1, "it moves with its button"); });
  await p.setViewportSize({ width: 1000, height: 260 });
  await eventually(async () => { const [, m] = await boxes(); assert.ok(m.top >= 8 && m.top + m.tall <= 252.5, `from ${m.top}, ${m.tall} tall`); });
  await p.setViewportSize({ width: 1000, height: 760 });
  await p.keyboard.press("Escape");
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
