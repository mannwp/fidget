import assert from "node:assert/strict";
import { eventually, key } from "../../../scripts/help.mjs";

export const check = async (p) => {
  await key(p, "button", "Enter");
  await eventually(async () => assert.equal(await p.locator("[role=status]").textContent(), "Copied"));
  assert.equal(await p.evaluate(() => navigator.clipboard.readText()), "pnpm add @studio/tokens");
};

export const pose = async (p) => { await p.click("button"); await p.waitForTimeout(900); };

export const scene = async (p, s) => { await p.click("button"); await s(100); await s(120); await s(180); await s(700); await s(1700); };
