import assert from "node:assert/strict";
import { eventually, mid } from "../../../scripts/help.mjs";

const STUB = ".fg-stub button";
const status = (p) => p.textContent(".fg-stub [role=status]");
const pull = async (p, by, steps = 12) => { const b = await mid(p, STUB); await p.mouse.move(b.x, b.t + 30); await p.mouse.down(); await p.mouse.move(b.x + by, b.t + 30, { steps }); };

export const check = async (p) => {
  const over = await p.locator(".fg-stub [data-strip]").evaluateAll((all) => all.slice(1).map((el, i) => all[i].getBoundingClientRect().bottom - el.getBoundingClientRect().top));
  assert.ok(Math.min(...over) > 0.5, "strips that only touch leave a line through the words");
  await p.click(STUB);
  await pull(p, 60);
  await p.waitForTimeout(200);
  await p.mouse.up();
  await p.waitForTimeout(500);
  assert.equal(await status(p), "", "a click or half a pull uses nothing");
  // The teeth that broke stay broken, so a second half finishes it.
  await pull(p, 62);
  await eventually(async () => assert.equal(await status(p), "Good trip"));
  await p.mouse.up();
  await p.click("text=New ticket");
  assert.equal(await status(p), "");
  // However often it is clicked, only a pull tears it.
  await p.dblclick(STUB);
  await p.waitForTimeout(600);
  await p.click(STUB);
  await p.waitForTimeout(600);
  assert.equal(await status(p), "", "clicks use nothing");
  await p.locator(STUB).press("Enter");
  await eventually(async () => assert.equal(await status(p), "Good trip"));
  await eventually(async () => assert.equal(await p.locator(".fg-stub-loose").evaluate((el) => el.style.visibility), "hidden"));
};

export const pose = async (p) => { await pull(p, 48); await p.waitForTimeout(500); };

export const scene = async (p, s) => {
  await pull(p, 25, 6); await s(300);
  const b = await mid(p, STUB);
  await p.mouse.move(b.x + 60, b.t + 34, { steps: 6 }); await s(300);
  await p.mouse.up(); await s(500);
  await pull(p, 40, 6); await s(300);
  await p.mouse.move(b.x + 64, b.t + 34, { steps: 6 }); await s(20); await s(80); await s(120); await s(500);
  await p.mouse.up(); await p.mouse.move(5, 5);
};
