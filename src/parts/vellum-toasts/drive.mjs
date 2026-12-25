import assert from "node:assert/strict";
import { eventually, key } from "../../../scripts/help.mjs";

export const check = async (p) => {
  await p.click("text=Charge card");
  await p.waitForSelector("[role=alert]:has-text('Card declined')");
  await p.click("text=Invite Mira");
  await key(p, "[aria-label='Dismiss: Mira joined the project']", "Enter");
  assert.equal(await p.evaluate(() => document.activeElement.ariaLabel), "Dismiss: Card declined", "the focus moves on to the next sheet");
  await key(p, "[aria-label='Dismiss: Card declined']", "Enter");
  await eventually(async () => assert.equal(await p.locator("[role=alert]").count(), 0));
  // A message waits while the tab is in the background, then leaves by itself.
  const away = (hidden) => p.evaluate((h) => { Object.defineProperty(document, "hidden", { value: h, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }, hidden);
  await p.click("text=Send invoice");
  await p.mouse.move(2, 2);
  await p.evaluate(() => document.activeElement.blur());
  await away(true);
  await p.waitForTimeout(6800);
  assert.equal(await p.locator("text=Invoice sent").count(), 1, "left while nobody was looking");
  await away(false);
  await eventually(async () => assert.equal(await p.locator("text=Invoice sent").count(), 0), 8000);
};

export const pose = async (p) => { await p.click("text=Send invoice"); await p.waitForTimeout(700); await p.click("text=Charge card"); await p.waitForTimeout(380); };

export const scene = async (p, s) => { await p.click("text=Send invoice"); await s(150); await s(200); await s(900); await p.click("text=Charge card"); await s(300); await s(900); await p.click("text=Invite Mira"); await s(1200); await p.hover(".fg-vellum-sheet"); await s(700); };
