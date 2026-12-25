import assert from "node:assert/strict";
import { jump, key } from "../../../scripts/help.mjs";

export const check = async (p) => {
  await key(p, "[type=checkbox]", "Space");
  assert.ok(await p.isChecked("[type=checkbox]"));
  // Forced, because the invisible checkbox lies over the words and takes the click.
  await p.click("text=I have read", { force: true });
  assert.ok(!(await p.isChecked("[type=checkbox]")), "the words are part of the target");
  if (await p.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
  // Ticked again while it breaks, the pieces go first and then new wax is poured. Before, they vanished in one frame.
  const most = await jump(p, "[type=checkbox]", [2000, 120, 900]);
  assert.ok(most < 0.7, `${most.toFixed(2)} of the drawing changed in one frame`);
};

export const pose = async (p) => { await p.click("[type=checkbox]"); await p.waitForTimeout(2600); };

export const scene = async (p, s) => { await p.click("[type=checkbox]"); await s(60); await s(60); await s(100); await s(120); await s(200); await s(1800); await p.click("[type=checkbox]"); await s(70); await s(90); await s(90); };
