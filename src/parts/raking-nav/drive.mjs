import assert from "node:assert/strict";
import { eventually, key } from "../../../scripts/help.mjs";

export const check = async (p) => {
  await key(p, "a:has-text('Visit')", "Enter");
  await eventually(async () => assert.equal(await p.innerText("[aria-current=page]"), "Visit"));
};

export const pose = async (p) => { await p.hover("text=Visit"); await p.waitForTimeout(700); };

export const scene = async (p, s) => { await p.hover("text=Bookshop"); await s(80); await s(120); await s(700); await p.hover("text=Exhibitions"); await s(150); await s(700); };
