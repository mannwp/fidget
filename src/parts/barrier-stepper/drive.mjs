import assert from "node:assert/strict";
import { attr, eventually, key, mid } from "../../../scripts/help.mjs";

export const check = async (p) => {
  await key(p, "[role=spinbutton]", "ArrowUp");
  assert.equal(await attr(p, "[role=spinbutton]", "aria-valuenow"), "5");
  await key(p, "[role=spinbutton]", "End");
  assert.equal(await attr(p, "[role=spinbutton]", "aria-valuenow"), "24");
  assert.ok(await p.locator("[aria-label^=More]").isDisabled());
  await p.locator("[aria-label^=Fewer]").click();
  await eventually(async () => assert.equal(await attr(p, "[role=spinbutton]", "aria-valuenow"), "23"));
};

export const pose = async (p) => { await p.click("[aria-label^=More]"); await p.waitForTimeout(900); };

export const scene = async (p, s) => { const b = await mid(p, "[aria-label^=More]"); await p.mouse.move(b.x, b.y); await p.mouse.down(); await p.mouse.up(); await s(20); await s(20); await s(20); await s(700); await p.mouse.down(); await p.waitForTimeout(1500); await p.mouse.up(); await s(900); };
