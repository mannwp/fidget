import assert from "node:assert/strict";
import { attr, box, eventually } from "../../../scripts/help.mjs";

const light = (p, is) => eventually(async () => assert.equal(await attr(p, ".fg-punch", "data-light"), is));

export const check = async (p) => {
  const input = p.locator("input");
  await input.focus();
  await p.keyboard.type("4x08 16");
  assert.equal(await input.inputValue(), "40816", "digits only");
  await p.keyboard.press("Home");
  await p.keyboard.type("9");
  assert.equal(await input.inputValue(), "408169", "always at the end");
  await light(p, "full");
  await p.keyboard.press("Backspace");
  await p.keyboard.type("2");
  await light(p, "wrong");
  assert.equal(await attr(p, "input", "aria-invalid"), "true");
  await p.keyboard.press("ControlOrMeta+a");
  await p.evaluate(() => navigator.clipboard.writeText("408-169"));
  await p.keyboard.press("ControlOrMeta+v");
  await light(p, "full");
  await input.fill("40");
  await p.keyboard.press("ControlOrMeta+v");
  assert.equal(await input.inputValue(), "408169", "a whole code takes the place of the first digits");
  await p.setViewportSize({ width: 300, height: 600 });
  await eventually(async () => assert.ok((await box(p, ".fg-punch-card")).width <= 300, "it fits a narrow phone"));
};

export const pose = async (p) => { await p.fill("input", "40816"); await p.waitForTimeout(900); };

export const scene = async (p, s) => {
  await p.click("input"); await s(200);
  await p.keyboard.type("4"); await s(60); await s(300); await s(200);
  await p.keyboard.type("0816", { delay: 160 }); await s(300);
  await p.keyboard.type("2"); await s(700);
  await p.keyboard.press("Backspace"); await s(200);
  await p.keyboard.type("9"); await s(900);
};
