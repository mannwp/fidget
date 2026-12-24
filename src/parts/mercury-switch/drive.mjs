import assert from "node:assert/strict";
import { attr, eventually, key } from "../../../scripts/help.mjs";

export const check = async (p) => {
  await key(p, "[role=switch]", "Space");
  await eventually(async () => assert.equal(await attr(p, "[role=switch]", "aria-checked"), "true"));
};

export const pose = async (p) => { await p.click("[role=switch]"); await p.waitForTimeout(190); };

export const scene = async (p, s) => { await p.click("[role=switch]"); for (let i = 0; i < 6; i++) await s(25); await s(700); await p.click("[role=switch]"); await s(60); };
