import assert from "node:assert/strict";
import { attr, eventually } from "../../../scripts/help.mjs";

const long = " If nobody answers, leave it with Ines at the flower shop next door, she is there until six.";
export const check = async (p) => {
  const says = (text) => eventually(async () => assert.equal(await p.textContent(".fg-tape [role=status]"), text));
  const valid = () => p.locator("textarea").evaluate((el) => el.checkValidity());
  assert.equal(await p.textContent(".fg-tape-top span"), "55 left");
  await p.fill("textarea", "Knock twice.");
  await p.locator("textarea").press("End");
  await p.keyboard.type(" Or ring");
  assert.equal(await p.textContent(".fg-tape-top span"), "100 left");
  assert.equal(await p.textContent(".fg-tape [role=status]"), "", "quiet while typing");
  await says("100 left");
  assert.ok(await valid());
  // Too much text stays where it is and is marked, so that nothing pasted is lost.
  await p.fill("textarea", "x".repeat(132));
  await says("12 too many");
  assert.equal(await attr(p, "textarea", "aria-invalid"), "true");
  assert.ok(!(await valid()), "a form does not send it");
  await p.locator("textarea").press("ControlOrMeta+a");
  await p.keyboard.press("Backspace");
  await says("120 left");
  assert.ok(await valid());
};

export const pose = async (p) => { await p.locator("textarea").press("ControlOrMeta+End"); await p.keyboard.type(" If nobody answers, leave it with Ines at the flower shop."); await p.locator("textarea").evaluate((el) => el.blur()); await p.waitForTimeout(1500); };

export const scene = async (p, s) => {
  await p.click("textarea"); await p.keyboard.press("ControlOrMeta+End");
  await p.keyboard.type(long.slice(0, 45), { delay: 8 }); await s(20); await s(500);
  await p.keyboard.type(long.slice(45), { delay: 4 }); await s(30); await s(90); await s(120); await s(200); await s(1500);
  await p.fill("textarea", "Blue door."); await s(50); await s(80); await s(100); await s(600);
  await p.fill("textarea", ""); await s(700);
};
