import assert from "node:assert/strict";
import { attr, eventually, key } from "../../../scripts/help.mjs";

export const check = async (p) => {
  await key(p, "[aria-label^=Payment]", "Enter");
  await eventually(async () => assert.match(await attr(p, "[aria-current=step]", "aria-label"), /^Payment/));
};

export const pose = async (p) => { await p.click("text=Continue"); await p.waitForTimeout(1800); };

export const scene = async (p, s) => { await s(900); await p.click("text=Continue"); await s(350); await s(1200); await p.click("text=Continue"); await s(1600); await p.click("text=Place order"); await s(2200); };
