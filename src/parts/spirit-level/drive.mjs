import assert from "node:assert/strict";
import { attr, eventually, key } from "../../../scripts/help.mjs";

export const check = async (p) => {
  const says = (words) => eventually(async () => assert.equal(await attr(p, "[role=meter]", "aria-valuetext"), words));
  await says("37 h, On target");
  await key(p, "text=Log 3 hours", "Enter");
  await says("40 h, 3 h over");
  await key(p, "text=Take 3 off", "Enter");
  await key(p, "text=Take 3 off", "Enter");
  await says("34 h, 3 h under");
  // Far past the end the number stays true and the bubble stays in the glass.
  for (let i = 0; i < 7; i++) await key(p, "text=Log 3 hours", "Enter");
  await says("55 h, 18 h over");
  assert.equal(await attr(p, "[role=meter]", "aria-valuenow"), "47");
};

export const pose = async (p) => { await p.click("text=Log 3 hours"); await p.waitForTimeout(1500); };

export const scene = async (p, s) => {
  await p.click("text=Log 3 hours"); await s(100); await s(200); await s(300); await s(1500);
  for (let i = 0; i < 4; i++) await p.click("text=Log 3 hours");
  await s(200); await s(1800);
  for (let i = 0; i < 9; i++) await p.click("text=Take 3 off");
  await s(200); await s(2000);
};
