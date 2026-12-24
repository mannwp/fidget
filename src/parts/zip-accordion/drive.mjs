import assert from "node:assert/strict";
import { eventually } from "../../../scripts/help.mjs";

export const check = async (p) => {
  const [button, panel] = [p.locator("button").nth(1), p.locator("[role=region]").nth(1)];
  const shows = (yes) => eventually(async () => {
    assert.equal(await button.getAttribute("aria-expanded"), String(yes));
    assert.equal(await p.getByText("Cold, inside out").isVisible(), yes);
    const [box, text] = await panel.evaluate((el) => [el.offsetHeight, el.firstElementChild.offsetHeight]);
    assert.equal(box, yes ? text : 0, "as tall as its text, or nothing");
  });
  await shows(false);
  await button.press("Enter");
  await shows(true);
  await button.press("Space");
  await shows(false);
};

export const pose = async (p) => { await p.locator("button").nth(0).click(); await p.waitForTimeout(1400); await p.locator("button").nth(1).click(); await p.waitForTimeout(330); };

export const scene = async (p, s) => {
  await p.locator("button").nth(0).click(); await s(120); await s(150); await s(1200);
  await p.locator("button").nth(1).click(); await s(90); await s(110); await s(130); await s(150); await s(200); await s(1300);
};
