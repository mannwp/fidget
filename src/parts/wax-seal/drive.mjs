import assert from "node:assert/strict";
import { key } from "../../../scripts/help.mjs";

export const check = async (p) => {
  await key(p, "[type=checkbox]", "Space");
  assert.ok(await p.isChecked("[type=checkbox]"));
  // Forced, because the invisible checkbox lies over the words and takes the click.
  await p.click("text=I have read", { force: true });
  assert.ok(!(await p.isChecked("[type=checkbox]")), "the words are part of the target");
};

export const pose = async (p) => { await p.click("[type=checkbox]"); await p.waitForTimeout(2600); };

export const scene = async (p, s) => { await p.click("[type=checkbox]"); await s(60); await s(60); await s(100); await s(120); await s(200); await s(1800); await p.click("[type=checkbox]"); await s(70); await s(90); await s(90); };
