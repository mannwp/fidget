import assert from "node:assert/strict";
import { box, eventually } from "../../../scripts/help.mjs";

const PAD = ".fg-sign-pad";
// Something like "Ines" with a tail, as shares of the pad's width.
const NAME = [
  [[0.17, 0.12], [0.15, 0.2], [0.13, 0.29], [0.12, 0.31]],
  [[0.2, 0.31], [0.23, 0.22], [0.25, 0.2], [0.245, 0.27], [0.27, 0.3], [0.31, 0.21], [0.33, 0.21], [0.33, 0.29], [0.37, 0.29], [0.41, 0.24], [0.4, 0.2], [0.37, 0.23], [0.38, 0.3], [0.43, 0.29], [0.49, 0.2], [0.5, 0.26], [0.47, 0.31], [0.55, 0.29], [0.66, 0.24], [0.8, 0.26], [0.86, 0.22]],
];
/** Draws through the points along a smooth curve. */
const draw = async (p, line, wait = 6) => {
  const b = await box(p, PAD);
  const at = (i) => line[Math.min(line.length - 1, Math.max(0, i))];
  const to = ([x, y]) => p.mouse.move(b.x + x * b.width, b.y + y * b.width);
  await to(line[0]);
  await p.mouse.down();
  for (let i = 0; i < line.length - 1; i++)
    for (let t = 0.2; t <= 1.001; t += 0.2) {
      await to([0, 1].map((k) => 0.5 * (2 * at(i)[k] + (at(i + 1)[k] - at(i - 1)[k]) * t + (2 * at(i - 1)[k] - 5 * at(i)[k] + 4 * at(i + 1)[k] - at(i + 2)[k]) * t * t + (3 * at(i)[k] - at(i - 1)[k] - 3 * at(i + 1)[k] + at(i + 2)[k]) * t ** 3)));
      await p.waitForTimeout(wait);
    }
};

export const check = async (p) => {
  const sent = () => p.inputValue(".fg-sign input[type=hidden]");
  const marks = () => p.evaluate(() => { const c = document.querySelector(".fg-sign canvas"); return c.getContext("2d").getImageData(0, 0, c.width, c.height).data.reduce((n, v, i) => n + (i % 4 === 3 && v > 90), 0); });
  await p.locator(".fg-sign input[type=text]").press("I");
  await p.keyboard.type("nes");
  assert.match(await sent(), /^data:image\/png;base64,/);
  assert.equal(await p.textContent(".fg-sign [role=status]"), "Signed");
  const typed = await sent();
  await draw(p, NAME[0], 0);
  await p.mouse.up();
  assert.equal(await p.inputValue(".fg-sign input[type=text]"), "", "drawing takes the place of typing");
  await eventually(async () => assert.ok((await marks()) > 60, "ink on the pad"));
  assert.notEqual(await sent(), typed);
  await p.setViewportSize({ width: 340, height: 700 });
  await eventually(async () => assert.ok((await marks()) > 40, "still there after a resize"));
  await p.locator(".fg-sign button").press("Enter");
  assert.equal(await sent(), "");
  await eventually(async () => assert.equal(await marks(), 0));
  await p.click(PAD);
  assert.equal(await p.evaluate(() => document.activeElement.type), "text", "a tap on an empty pad is for typing");
};

export const pose = async (p) => { for (const line of NAME) { await draw(p, line, 8); await p.mouse.up(); } };

export const scene = async (p, s) => {
  await draw(p, NAME[0], 25); await s(20); await s(500); await p.mouse.up();
  await draw(p, NAME[1].slice(0, 12), 5); await s(); await draw(p, NAME[1], 5); await p.mouse.up(); await s(); await s(700); await s(2200);
  await p.click(".fg-sign button"); await s(80); await p.keyboard.type("Ines Moreau"); await s(100);
};
