import assert from "node:assert/strict";
import { attr, eventually } from "../../../scripts/help.mjs";

export const check = async (p) => {
  await eventually(async () => assert.equal(await attr(p, ".fg-dark", "data-state"), "done"), 9000);
  await p.click("text=Print another");
  assert.equal(await p.getByRole("img", { name: /sunglasses/ }).count(), 1, "read out before it has developed");
};

export const pose = async (p) => { await p.click("text=Print another"); await p.waitForTimeout(1900); };

export const scene = async (p, s) => { await p.click("text=Print another"); for (let i = 0; i < 5; i++) await s(620); await s(500); await s(300); await s(900); };
