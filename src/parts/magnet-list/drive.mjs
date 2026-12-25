import assert from "node:assert/strict";
import { attr, eventually, key } from "../../../scripts/help.mjs";

const order = (p) => p.evaluate(() => [...document.querySelectorAll(".fg-mag li > span")].map((s) => s.textContent.split(" ")[0]).join(" "));
const says = (p, words) => eventually(async () => assert.match(await p.textContent(".fg-mag [role=status]"), words));
const grip = (n) => `.fg-mag li:nth-child(${n}) button`;

export const check = async (p) => {
  await key(p, grip(2), "Space");
  await says(p, /^Prime picked up at position 2 of 5/);
  await p.keyboard.press("ArrowDown");
  await says(p, /^Prime, position 3 of 5/);
  await p.keyboard.press("Escape");
  await says(p, /^Prime is back at position 2/);
  assert.equal(await order(p), "Sand Prime First True New");
  await p.keyboard.press("Enter");
  await p.keyboard.press("End");
  await p.keyboard.press("Enter");
  await says(p, /^Prime dropped at position 5 of 5/);
  assert.equal(await order(p), "Sand First True New Prime");
  assert.equal(await p.evaluate(() => document.activeElement.getAttribute("aria-label")), "Move Prime", "keeps its focus");
  // With a mouse, from anywhere on the strip.
  const b = await p.locator(".fg-mag li").first().boundingBox();
  await p.mouse.move(b.x + 40, b.y + 24);
  await p.mouse.down();
  await p.mouse.move(b.x + 44, b.y + 24 + 112, { steps: 8 });
  assert.equal(await order(p), "Sand First True New Prime", "nothing changes until it is put down");
  await p.mouse.up();
  assert.equal(await order(p), "First True Sand New Prime");
  // Everything comes to rest in its own place.
  await eventually(async () => assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll(".fg-mag li")].map((li) => li.style.transform)), ["", "", "", "", ""]));
  assert.equal(await attr(p, grip(3), "aria-pressed"), "false");
  // A press on another strip keeps what the keyboard has just moved.
  await key(p, grip(1), "Enter");
  await p.keyboard.press("End");
  await p.locator(".fg-mag li > span").nth(1).click();
  await eventually(async () => assert.equal(await order(p), "True Sand New Prime First"));
};

const grab = async (p, n) => { const b = await p.locator(".fg-mag li").nth(n).boundingBox(); await p.mouse.move(b.x + 90, b.y + 24); await p.mouse.down(); return (dy, steps = 6) => p.mouse.move(b.x + 96, b.y + 24 + dy, { steps }); };

export const pose = async (p) => { const to = await grab(p, 3); await to(-34); await p.waitForTimeout(500); };

export const scene = async (p, s) => {
  const to = await grab(p, 1); await s(250);
  await to(12); await s(300); await to(26); await s(300); await to(34); await s(20); await s(30); await s(300);
  await to(80); await s(300); await to(150); await s(300); await p.mouse.up(); await s(20); await s(40); await s(500);
};
