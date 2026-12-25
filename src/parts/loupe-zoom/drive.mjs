import assert from "node:assert/strict";
import { attr, eventually, key, mid } from "../../../scripts/help.mjs";

const lens = (p) => p.locator(".fg-loupe-lens").evaluate((el) => { const b = el.getBoundingClientRect(); return { on: getComputedStyle(el).display !== "none", x: b.x }; });

export const check = async (p) => {
  await key(p, ".fg-loupe button", "Enter");
  assert.equal(await attr(p, ".fg-loupe button", "aria-pressed"), "true");
  await eventually(async () => assert.ok((await lens(p)).on));
  const from = (await lens(p)).x;
  await key(p, ".fg-loupe button", "ArrowRight");
  await eventually(async () => assert.ok((await lens(p)).x > from + 15, "the arrows move it"));
  await key(p, ".fg-loupe button", "Escape");
  await eventually(async () => assert.ok(!(await lens(p)).on));
  // A mouse needs no click, and takes the glass away with it.
  const b = await mid(p, ".fg-loupe");
  await p.mouse.move(b.x, b.y, { steps: 3 });
  await eventually(async () => assert.ok((await lens(p)).on));
  await p.mouse.move(2, 2);
  await eventually(async () => assert.ok(!(await lens(p)).on));
  // On a phone the glass reaches past the edge of the page, which may not become wider for it.
  await p.setViewportSize({ width: 390, height: 700 });
  const c = await mid(p, ".fg-loupe");
  await p.mouse.move(c.l + c.width - 4, c.y, { steps: 3 });
  await eventually(async () => assert.ok((await lens(p)).x > 200));
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
  // On a zoomed page it is whole where there is room, and still ends with the page.
  await p.setViewportSize({ width: 1000, height: 700 });
  const glass = () => p.locator(".fg-loupe-lens").evaluate((el) => ({ wide: el.offsetWidth / el.offsetHeight, right: el.getBoundingClientRect().right }));
  for (const [zoom, width] of [[0.5, 1500], [2, 480]]) {
    await p.locator(".fg-loupe").evaluate((el, [z, w]) => { el.parentElement.style.zoom = z; Object.assign(el.style, { width: `${w}px`, maxWidth: "none" }); }, [zoom, width]);
    await p.mouse.move(2, 2);
    await eventually(async () => assert.ok(!(await lens(p)).on));
    const d = await mid(p, ".fg-loupe");
    await p.mouse.move(d.l + d.width * (zoom < 1 ? 0.85 : 0.99), d.t + 100, { steps: 3 });
    await eventually(async () => { const g = await glass(); assert.ok((await lens(p)).on && (zoom < 1 ? g.wide === 1 : g.wide < 1 && g.right <= 1000.5), `zoom ${zoom}: ${JSON.stringify(g)}`); });
  }
  // Without shaders the picture in the glass is cropped, not squashed, like the one under it.
  await p.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return kind === "webgl2" ? null : get.call(this, kind, ...more); }; });
  await p.reload();
  await p.addStyleTag({ content: ".fg-loupe{aspect-ratio:3!important}" });
  await eventually(async () => {
    await key(p, ".fg-loupe button", "ArrowRight");
    if (!(await lens(p)).on) await key(p, ".fg-loupe button", "Enter");
    const [w, h, nw, nh] = await p.evaluate(() => { const i = document.querySelector(".fg-loupe img"); return [...document.querySelector(".fg-loupe-lens[data-flat]").style.backgroundSize.split(" ").map(parseFloat), i.naturalWidth, i.naturalHeight]; });
    assert.ok(Math.abs(w / h - nw / nh) < 0.01, `${w} by ${h}`);
  });
};

export const pose = async (p) => { const b = await mid(p, ".fg-loupe"); await p.mouse.move(b.x + 8, b.y, { steps: 4 }); await p.waitForTimeout(700); };

export const scene = async (p, s) => {
  const b = await mid(p, ".fg-loupe"), to = (x, y, o) => p.mouse.move(b.l + b.width * x, b.t + b.height * y, o);
  await to(0.4, 0.5, { steps: 3 }); await s(40); await s(60); await s(500);
  await to(0.7, 0.35, { steps: 12 }); await s(200);
  await to(0.98, 0.95, { steps: 12 }); await s(200);
  await p.mouse.move(2, 2); await s(60); await s(400);
};
