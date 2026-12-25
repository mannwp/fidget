import assert from "node:assert/strict";
import { eventually, key } from "../../../scripts/help.mjs";

export const check = async (p) => {
  const at = (n) => eventually(async () => assert.equal(await p.innerText(".fg-edge [aria-current=page]"), String(n)));
  const row = () => p.evaluate(() => [...document.querySelectorAll(".fg-edge li")].slice(1, -1).map((li) => li.textContent).join(" "));
  await at(9);
  assert.equal(await row(), "1 … 8 9 10 … 48");
  await key(p, "[aria-label='Next page']", "Enter");
  await at(10);
  await key(p, "[aria-label='Page 48']", "Enter");
  await at(48);
  assert.equal(await row(), "1 … 44 45 46 47 48");
  assert.equal(await p.evaluate(() => document.activeElement.textContent), "48", "the focus stays on the page you chose");
  // At the end the arrow does nothing, and does not throw the focus away.
  await key(p, "[aria-label='Next page']", "Enter");
  await at(48);
  assert.equal(await p.evaluate(() => document.activeElement.ariaLabel), "Next page");
  await key(p, "[aria-label='Page 1']", "Enter");
  await at(1);
  assert.equal(await row(), "1 2 3 4 5 … 48");
};

export const pose = async (p) => { await p.click("[aria-label='Page 48']"); await p.mouse.move(2, 2); await p.waitForTimeout(260); };

export const scene = async (p, s) => {
  await p.click("[aria-label='Next page']"); for (let i = 0; i < 6; i++) await s(5); await s(500);
  await p.click("[aria-label='Page 48']"); await s(60); await s(60); await s(80); await s(80); await s(700);
  await p.click("[aria-label='Page 1']"); await s(60); await s(60); await s(80); await s(700);
};
