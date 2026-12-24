import assert from "node:assert/strict";

export const check = async (p) => {
  assert.equal(await p.locator("[role=status]").textContent().then((t) => t.includes("Loading your library")), true);
};

export const pose = async (p) => { await p.waitForTimeout(1200); };

export const scene = async (p, s) => { for (let i = 0; i < 8; i++) await s(850); };
