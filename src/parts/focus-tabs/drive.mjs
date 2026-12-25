import assert from "node:assert/strict";
import { eventually, key } from "../../../scripts/help.mjs";

export const check = async (p) => {
  await key(p, "[role=tab][aria-selected=true]", "End");
  await eventually(async () => assert.match(await p.innerText("[role=tab][aria-selected=true]"), /Landscapes/));
  await eventually(async () => assert.match(await p.innerText("[role=tabpanel]:not([inert])"), /cotton paper/));
  // Alt and an arrow go through the history. They are not for the tabs.
  await p.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", altKey: true, bubbles: true, cancelable: true })));
  assert.match(await p.innerText("[role=tab][aria-selected=true]"), /Landscapes/);
};

export const pose = async (p) => { await p.click("[role=tab] >> nth=1"); await p.waitForTimeout(1200); };

export const scene = async (p, s) => { await p.click("text=Landscapes"); await s(60); await s(120); await s(150); await s(900); await p.click("text=Portraits"); await s(120); };
