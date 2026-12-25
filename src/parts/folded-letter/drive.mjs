import assert from "node:assert/strict";
import { eventually, key } from "../../../scripts/help.mjs";

const opened = (p, yes) => eventually(async () => assert.equal(await p.evaluate(() => document.querySelector("dialog").open), yes));
const focused = (p, text) => eventually(async () => assert.match(await p.evaluate(() => document.activeElement.textContent), text));
const still = (p) => eventually(async () => assert.equal(await p.locator(".fg-letter-panel").count(), 0));

export const check = async (p) => {
  const go = "button:has-text('Cancel booking')";
  await key(p, go, "Enter");
  await opened(p, true);
  await focused(p, /Keep my room/);
  await still(p);
  assert.equal(await p.getByRole("dialog", { name: "Give up your room?" }).getByRole("button").count(), 3, "copies are gone");
  await p.keyboard.press("Escape");
  await opened(p, false);
  await focused(p, /Cancel booking/);
  // Asked for again while it is still folding up.
  await key(p, go, "Enter");
  await p.keyboard.press("Enter");
  await opened(p, false);
  await key(p, go, "Enter");
  await opened(p, true);
  // A press outside closes it. Letting go outside after a press inside does not.
  await still(p);
  const b = await p.locator(".fg-letter-title").boundingBox();
  await p.mouse.move(b.x + 5, b.y + 5);
  await p.mouse.down();
  await p.mouse.move(4, 4);
  await p.mouse.up();
  await p.waitForTimeout(400);
  await opened(p, true);
  await p.mouse.click(4, 4);
  await opened(p, false);
};

export const pose = async (p) => { await p.click("text=Cancel booking"); await p.waitForTimeout(190); };

export const scene = async (p, s) => {
  await p.click("text=Cancel booking"); for (let i = 0; i < 6; i++) await s(15); await s(700);
  await p.click("text=Keep my room"); await s(15); await s(15); await s(15); await s(500);
};
