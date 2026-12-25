import assert from "node:assert/strict";
import { eventually, key, mid } from "../../../scripts/help.mjs";

export const check = async (p) => {
  await key(p, "[type=range]", "ArrowRight");
  assert.equal(await p.inputValue("[type=range]"), "39");
  // In a form, a reset brings the first value back.
  await p.locator(".fg-prism").evaluate((el) => { const form = document.createElement("form"); el.replaceWith(form); form.append(el); });
  await key(p, "[type=range]", "ArrowRight");
  await p.locator("form").evaluate((form) => form.reset());
  await eventually(async () => assert.equal(await p.inputValue("[type=range]"), "38"));
};

export const scene = async (p, s) => { const b = await mid(p, "input"); await p.mouse.move(b.l + 170, b.y); await p.mouse.down(); await p.mouse.move(b.l + 250, b.y, { steps: 4 }); await s(20); await s(300); await p.mouse.move(b.l + 90, b.y, { steps: 3 }); await s(30); await p.mouse.up(); await s(500); };
