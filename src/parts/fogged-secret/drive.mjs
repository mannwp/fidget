import assert from "node:assert/strict";
import { attr, box, eventually, key, mid } from "../../../scripts/help.mjs";

export const check = async (p) => {
  // Wiping leaves a drop now and then. While one runs, a machine without a graphics card draws the words less sharply.
  await p.evaluate(() => (Math.random = () => 0.5));
  // On a zoomed page the patch is wiped where the pointer is.
  await p.evaluate(() => (document.querySelector(".fg-fog").parentElement.style.zoom = 2));
  await eventually(async () => {
    const b = await box(p, ".fg-fog"), [x, y] = [0.25, 0.4];
    for (const dx of [-30, 0, 30]) await p.mouse.move(b.x + b.width * x + dx, b.y + b.height * y);
    await p.waitForTimeout(60);
    // Behind the mist the pane is dark, and the mist itself is light.
    const dark = await p.evaluate(([x, y]) => { const c = document.querySelector(".fg-fog canvas"), g = Object.assign(document.createElement("canvas"), { width: c.width, height: c.height }).getContext("2d", { willReadFrequently: true }); g.drawImage(c, 0, 0); const d = g.getImageData(c.width * x - 10, c.height * y - 10, 20, 20).data; return Math.min(...d.filter((_, i) => i % 4 === 0)); }, [x, y]);
    assert.ok(dark < 45, `still misted under the pointer: ${dark}`);
  });
  await p.evaluate(() => (document.querySelector(".fg-fog").parentElement.style.zoom = ""));
  const before = await attr(p, "button", "aria-pressed");
  await key(p, "button", "Enter");
  await eventually(async () => assert.notEqual(await attr(p, "button", "aria-pressed"), before));
  // Turning a phone round must not fog over what was just revealed.
  const clear = () => p.evaluate(() => {
    const c = document.querySelector(".fg-fog canvas");
    const copy = Object.assign(document.createElement("canvas"), { width: c.width, height: c.height }).getContext("2d", { willReadFrequently: true });
    copy.drawImage(c, 0, 0);
    const px = copy.getImageData(0, 0, c.width, c.height).data;
    let white = 0;
    for (let i = 0; i < px.length; i += 4) white += px[i] > 225 && px[i + 2] > 225;
    return white;
  });
  await eventually(async () => assert.ok((await clear()) > 300, "readable"));
  await p.setViewportSize({ width: 340, height: 700 });
  await p.waitForTimeout(400);
  await eventually(async () => assert.ok((await clear()) > 300, "still readable after a resize"));
  if (!(await p.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches))) return;
  // With less motion it is covered at once, not over a second or two.
  await p.evaluate(async () => { document.querySelector(".fg-fog button").click(); for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame); });
  assert.ok((await clear()) < 300, "covered at once");
};

export const pose = async (p) => { const b = await box(p, ".fg-fog"); await p.mouse.move(b.x + 10, b.y + 34); await p.mouse.move(b.x + b.width * 0.55, b.y + 44, { steps: 12 }); await p.mouse.move(b.x + 40, b.y + 74, { steps: 12 }); await p.mouse.move(b.x + b.width * 0.62, b.y + 84, { steps: 12 }); };

export const scene = async (p, s) => { const b = await mid(p, ".fg-fog"); await p.mouse.move(b.l + 20, b.t + 40); await p.mouse.move(b.l + 170, b.t + 48, { steps: 10 }); await p.mouse.move(b.l + 60, b.t + 80, { steps: 10 }); await p.mouse.move(b.l + 200, b.t + 95, { steps: 10 }); await s(60); await s(900); await s(2600); await p.click(".fg-fog button"); await s(150); await s(250); await s(700); await p.click(".fg-fog button"); await s(2500); };
