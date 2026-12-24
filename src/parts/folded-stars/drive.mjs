import assert from "node:assert/strict";
import { key } from "../../../scripts/help.mjs";

const chosen = (p) => p.evaluate(() => document.querySelector(".fg-stars :checked")?.value);

export const check = async (p) => {
  await key(p, "[type=radio]", "Space");
  assert.equal(await chosen(p), "1");
  for (let i = 0; i < 3; i++) await p.keyboard.press("ArrowRight");
  assert.equal(await chosen(p), "4");
  // A click carries on from what pointing showed. Stars 3 and 4 may not jump back first, going down or up.
  await p.evaluate(() => {
    globalThis.folds = [];
    const send = WebGL2RenderingContext.prototype.uniform4fv;
    WebGL2RenderingContext.prototype.uniform4fv = function (at, up) { globalThis.folds.push([up[2], up[3]]); return send.call(this, at, up); };
  });
  for (const [stars, way] of [[2, -1], [5, 1]]) {
    const star = p.locator(".fg-stars label").nth(stars - 1);
    await star.hover();
    await p.waitForTimeout(900);
    await p.evaluate(() => globalThis.folds.splice(0, globalThis.folds.length - 1));
    await star.click();
    assert.equal(await chosen(p), String(stars));
    await p.waitForTimeout(900);
    const seen = await p.evaluate(() => globalThis.folds);
    assert.ok(seen.length > 1, "the stars were drawn");
    for (const up of seen) up.forEach((f, i) => assert.ok((f - seen[0][i]) * way > -0.03, `star ${i + 3} went from ${seen[0][i].toFixed(2)} to ${f.toFixed(2)} on the way to ${stars} stars`));
  }
};

export const pose = async (p) => { await p.getByLabel("4 stars").click(); await p.waitForTimeout(1500); };

export const scene = async (p, s) => {
  const star = (n) => p.locator(".fg-stars label").nth(n - 1);
  await star(3).hover(); await s(300);
  await star(4).click(); await s(60); await s(80); await s(100); await s(120); await s(900);
  await p.mouse.move(20, 20); await s(700);
  await star(2).click(); await s(120); await s(900);
};
