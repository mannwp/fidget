import assert from "node:assert/strict";
import { key } from "../../../scripts/help.mjs";

export const check = async (p) => {
  await key(p, "input[value=year]", "ArrowRight");
  assert.ok(await p.isChecked("input[value=life]"));
};

export const pose = async (p) => { await p.click("text=Lifetime"); await p.waitForTimeout(130); };

export const scene = async (p, s) => { await p.click("text=Lifetime"); await s(90); await s(150); await s(900); await p.click("text=Monthly"); await s(120); await s(900); };
