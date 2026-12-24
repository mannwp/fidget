import assert from "node:assert/strict";
import { attr, eventually, key } from "../../../scripts/help.mjs";

export const check = async (p) => {
  await key(p, "[role=switch]", "Enter");
  await eventually(async () => assert.equal(await attr(p, "[role=switch]", "aria-checked"), "true"));
  await eventually(async () => assert.equal(await p.locator(".demo-sky[data-dark]").count(), 1));
};

export const pose = async (p) => { await p.click("[role=switch]"); await p.addStyleTag({ content: ".og{color:#fff}" }); await p.waitForTimeout(1700); };

export const scene = async (p, s) => { await p.click("[role=switch]"); await s(130); await s(130); await s(150); await s(150); await s(200); await s(900); await p.click("[role=switch]"); await s(300); };
