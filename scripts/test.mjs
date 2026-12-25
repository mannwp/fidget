// Behaviour checks against the production build. Run `pnpm test` (builds first).
// Node reads the catalogue's TypeScript directly, which needs version 22.18 or newer.
import { availableParallelism } from "node:os";
import { preview } from "astro";
import { chromium } from "playwright";
import { once } from "node:events";
import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { eventually, sharp, jump } from "./help.mjs";
import { catalog, drives } from "./parts.mjs";
import { finder, PAGE, wordsOf } from "../src/site/find.ts";
import middleware, { wantsMarkdown } from "../middleware.ts";

const server = await preview({ root: ".", logLevel: "error", server: { port: 4399 } });
const base = `http://localhost:${server.port}`;
const slugs = catalog.map((p) => p.slug);
const browser = await chromium.launch({ channel: "chrome" });
const failures = [];
let passed = 0;

async function open(path, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1000, height: 760 }, permissions: ["clipboard-read", "clipboard-write"], ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && !/ReadPixels/.test(m.text()) && errors.push(m.text()));
  const res = await page.goto(base + path, { waitUntil: "load" });
  await page.waitForFunction(() => !document.querySelector("astro-island[ssr][client=load]"));
  // On a stage the part is a file of its own, which can come later than the page around it. Keys pressed before that are lost.
  if (path.startsWith("/stage/")) await page.waitForFunction(() => Object.keys(document.querySelector("astro-island [class^=fg-]") ?? {}).some((k) => k.startsWith("__react")));
  return { page, errors, res, close: () => context.close() };
}
// Keyboard only wherever the part has keyboard behaviour. Each runs twice: normally and with reduced motion.
assert.deepEqual(slugs.filter((s) => !drives[s].check), [], "these have no check in their drive.mjs");
assert.deepEqual(readdirSync("src/components/fidget").sort(), slugs.map((s) => `${s}.tsx`).sort(), "src/components/fidget and src/parts hold the same components");
// Two parts can end up on one page, so they may share neither a name nor a class name.
const twice = (list) => list.filter((x, i) => list.indexOf(x) !== i);
const styles = slugs.map((s) => readFileSync(`src/components/fidget/${s}.tsx`, "utf8").match(/<style href="(fg-\w+)" precedence="fidget">/)?.[1] ?? `${s} has no <style href="fg-...">`);
assert.deepEqual([...twice(catalog.map((p) => p.name)), ...twice(styles)], [], "used by two parts");
slugs.forEach((s, i) => {
  const css = readFileSync(`src/components/fidget/${s}.tsx`, "utf8").match(/const css = `([\s\S]*?)`;/)[1];
  const strays = [...css.replace(/\{[^{}]*\}/g, "{}").matchAll(/\.([a-z][\w-]*)/g)].map((m) => m[1]).filter((c) => c !== styles[i] && !c.startsWith(`${styles[i]}-`));
  assert.deepEqual(strays, [], `${s}: class names have to start with ${styles[i]}`);
});

const jobs = [];
for (const slug of slugs)
  for (const reducedMotion of ["no-preference", "reduce"])
    jobs.push([`${slug} (${reducedMotion})`, async () => {
      const { page, errors, close } = await open(`/stage/${slug}`, { reducedMotion });
      await drives[slug].check(page);
      assert.deepEqual(errors, []);
      await close();
    }]);

for (const slug of slugs)
  jobs.push([`${slug} in a window that changes size`, async () => {
    const { page, close } = await open(`/stage/${slug}`, { viewport: { width: 900, height: 600 }, deviceScaleFactor: 2 });
    await sharp(page);
    // Let the first drawing finish, or its last frame would hide a missed resize.
    await page.waitForTimeout(900);
    await page.setViewportSize({ width: 300, height: 600 });
    await page.waitForTimeout(500);
    await sharp(page);
    await close();
  }]);

jobs.push(["lenticular ribs stay even at both ends", async () => {
  const { page: p, close } = await open("/stage/checks", { viewport: { width: 900, height: 1500 }, reducedMotion: "reduce" });
  for (const end of ["Home", "End"]) {
    await p.locator("#lenti input").press(end);
    // One flat grey picture, so whatever changes along a row is the ribs. Compare how deep they are, one stretch at a time.
    await eventually(async () => {
      const depth = await p.evaluate(() => {
        const c = document.querySelector("#lenti canvas");
        const row = c.getContext("2d").getImageData(0, c.height >> 1, c.width, 1).data;
        const from = Math.round(c.width * (0.2)), out = [];
        for (let k = 0; k < 12; k++) {
          const part = Array.from({ length: 20 }, (_, i) => row[(from + k * 20 + i) * 4]);
          out.push(Math.max(...part) - Math.min(...part));
        }
        return out;
      });
      assert.ok(Math.min(...depth) > 3, `no ribs: ${depth}`);
      const jumps = depth.slice(1).map((d, i) => Math.abs(d - depth[i]));
      assert.ok(Math.max(...jumps) <= 6, `uneven ribs: ${depth}`);
    });
  }
  assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector("#lenti .fg-lenti-card")).transform), "none", "turned after drawing");
  await close();
}]);
jobs.push(["odd values, form reset and long lives", async () => {
  const { page: p, errors, close } = await open("/stage/checks", { viewport: { width: 900, height: 2400 } });
  const calls = (name) => p.evaluate((n) => globalThis.calls[n]?.length ?? 0, name);
  assert.equal(await p.getAttribute("[role=spinbutton][aria-label=Below]", "aria-valuenow"), "5", "starts inside its limits");
  // The prism is the only bright, coloured thing on the canvas, so its place shows in the pixels.
  const looks = (label) => p.evaluate((l) => document.querySelector(`[aria-label="${l}"]`).parentElement.querySelector("canvas").toDataURL(), label);
  const lost = await looks("Not a number");
  // Fewer points arrive while the last one is being read.
  await p.hover("#harp", { position: { x: 515, y: 150 } });
  await eventually(async () => assert.equal(await p.textContent("#harp output"), "6"));
  await p.locator("#change").press("Enter");
  await eventually(async () => assert.notEqual(await looks("Not a number"), lost, "recovers from NaN"));
  assert.equal(await p.textContent("#harp ol"), "MTW");

  // Turning round past the first day marks the days on the other side. Any CSS colour will do.
  const gold = p.locator("[aria-label=Gold]"), day = (n) => gold.locator("button", { hasText: new RegExp(`^${n}$`) });
  const inked = async (n) => {
    const b = await day(n).boundingBox(), c = await gold.locator("canvas").boundingBox();
    return gold.locator("canvas").evaluate((el, [x, y]) => el.getContext("2d").getImageData(x * (el.width / el.offsetWidth), y * (el.height / el.offsetHeight), 1, 1).data[3] > 60, [b.x + b.width / 2 - c.x, b.y + b.height * 0.7 - c.y]);
  };
  await day(14).click();
  for (const n of [23, 17, 12]) { await day(n).hover(); await p.waitForTimeout(250); }
  await eventually(async () => assert.deepEqual([await inked(12), await inked(13), await inked(14), await inked(16)], [true, true, true, false]));

  // Only a full hold with the main button confirms, once.
  const hold = p.locator("#crystal button"), b = await hold.boundingBox();
  await p.mouse.move(b.x + 20, b.y + 20);
  for (const [button, away, times] of [["right", 0, 0], ["left", 300, 0], ["left", 0, 1]]) {
    await p.mouse.down({ button });
    if (away) await p.mouse.move(b.x + 20, b.y + 20 + away);
    await p.waitForTimeout(600);
    await p.mouse.up({ button });
    assert.equal(await calls("crystal"), times, `${button} button, dragged ${away}`);
    await p.mouse.move(b.x + 20, b.y + 20);
  }
  await p.waitForTimeout(400);
  await hold.evaluate((el) => el.click());
  await eventually(async () => assert.equal(await calls("crystal"), 2, "a click from voice control"));

  assert.ok(!(await p.textContent("#form")).includes("hunter2"), "a password in clear text");
  await p.fill("#form >> internal:label=\"Name\"i", "Someone else");
  await p.fill(".fg-rope input", "tin boat on a long lake");
  await p.locator("[type=checkbox]").press("Space");
  await p.getByLabel("5 stars").press("Space");
  await p.locator("[type=reset]").press("Enter");
  await eventually(async () => assert.deepEqual(await p.evaluate(() => [document.querySelector(".fg-press-view").textContent, document.querySelector(".fg-rope input").value, document.querySelector(".fg-rope output").textContent, document.querySelector("[type=checkbox]").checked, document.querySelectorAll(".fg-stars [data-on]").length]), ["Ines", "", "", false, 2]));

  await p.evaluate(() => { globalThis.toast("Stays", { duration: Infinity }); for (let i = 0; i < 7; i++) globalThis.toast(`Goes ${i}`, { duration: 300 }); });
  await eventually(async () => assert.match(await p.textContent(".fg-vellum"), /^(?!.*Goes).*Stays/s));
  assert.deepEqual(errors, []);
  await close();
}]);
jobs.push(["your own content, a new list and a new theme", async () => {
  const { page: p, errors, close } = await open("/stage/checks", { viewport: { width: 900, height: 2800 }, reducedMotion: "reduce" });
  await p.click("text=Zip one");
  const look = (sel) => p.locator(sel).first().evaluate((el) => ["display", "fontWeight", "marginTop", "paddingTop", "paddingLeft", "borderTopWidth", "backgroundColor", "minHeight"].map((k) => `${k} ${getComputedStyle(el)[k]}`));
  for (const [mine, plain] of [[".fg-zip-body button", "button"], [".fg-zip-body h4", "h4"], [".fg-fuse-more strong", "strong"], [".fg-fuse-more button", "button"]])
    assert.deepEqual(await look(`#own ${mine}`), await look(`#plain ${plain}`), `${mine} must look the way its page made it`);
  // The canvases take their colour from the text around them.
  const drawn = () => p.evaluate(() => ["#own .fg-zip-line>canvas", "#harp canvas"].map((q) => document.querySelector(q).toDataURL()));
  const before = await drawn();
  await p.evaluate(() => (document.body.style.color = "#c03030"));
  await eventually(async () => (await drawn()).forEach((now, i) => assert.notEqual(now, before[i], `canvas ${i} kept the old colour`)));
  await p.locator("#change").press("Enter");
  await eventually(async () => assert.equal(await p.locator("text=Zip one").count(), 0));
  assert.equal(await p.locator("#own [aria-expanded=true]").count(), 0, "the row after a removed one stays shut");
  assert.deepEqual(errors, []);
  await close();
}]);
jobs.push(["right-to-left pages", async () => {
  // What is really on the screen, because the canvas is turned round after it is drawn.
  const at = async (p, sel, ...xs) => {
    const shot = (await p.locator(sel).first().screenshot()).toString("base64");
    return p.evaluate(async ([shot, xs]) => {
      const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${shot}`)).blob());
      const g = new OffscreenCanvas(img.width, img.height).getContext("2d");
      g.drawImage(img, 0, 0);
      return xs.map((x) => { const d = g.getImageData(x * img.width - 6, img.height / 2 - 4, 12, 8).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] - d[i + 2]; return sum / 96; });
    }, [shot, xs]);
  };
  const stars = await open("/stage/folded-stars");
  await stars.page.evaluate(() => (document.documentElement.dir = "rtl"));
  await stars.page.getByLabel("1 star", { exact: true }).press("Space");
  await stars.page.mouse.move(5, 5);
  await eventually(async () => {
    const [left, right] = await at(stars.page, ".fg-stars-row", 0.1, 0.9);
    assert.ok(right > 60 && left < 30, `the first star is on the right: ${left} ${right}`);
  });
  await stars.close();
  const { page: p, close } = await open("/stage/zip-accordion");
  await p.evaluate(() => {
    document.documentElement.dir = "rtl";
    globalThis.cuts = [];
    const body = document.querySelectorAll(".fg-zip-body")[1];
    new MutationObserver(() => globalThis.cuts.push([body.style.clipPath, body.offsetWidth])).observe(body, { attributes: true });
  });
  await p.locator(".fg-zip-ask").nth(1).click();
  await eventually(async () => assert.equal(await p.locator("[role=region]").nth(1).evaluate((el) => el.style.height), "auto"));
  // Halfway open, the text shows from the right: the cut is deepest there and has no depth on the left.
  const cuts = (await p.evaluate(() => globalThis.cuts)).filter(([c]) => c.startsWith("polygon"));
  assert.ok(cuts.length > 3, "the zip was seen moving");
  const deep = cuts.map(([c]) => c.match(/-?[\d.]+px/g).map(parseFloat)).map((n) => { const end = n.slice(4); return { left: end[1], right: end.at(-1), x: end.at(-2) }; });
  assert.ok(deep.some((d) => d.right > 20 && d.left === 0), JSON.stringify(deep.slice(0, 5)));
  assert.ok(deep.every((d, i) => Math.abs(d.x - cuts[i][1]) < 1), "the last corner is at the right edge");
  await close();
}]);
jobs.push(["callbacks fire once each", async () => {
  const { page: p, errors, close } = await open("/stage/checks", { viewport: { width: 900, height: 1500 } });
  const calls = (name) => p.evaluate((n) => globalThis.calls[n] ?? [], name);
  const box = await p.locator("[aria-label='More Seats']").boundingBox();
  await p.mouse.move(box.x + 8, box.y + 8);
  await p.mouse.down();
  await p.waitForTimeout(2200);
  await p.mouse.up();
  assert.deepEqual(await calls("barrier"), [2, 3], "holding at the limit");
  // A parent may refuse a change, and has to be asked again next time.
  await p.click("#mercury button");
  await p.click("#mercury button");
  assert.deepEqual(await calls("mercury"), [true, true]);
  await p.click("#ferro button");
  assert.equal((await calls("ferro")).length, 1, "your own pointer handler still runs");
  await eventually(async () => assert.equal(await p.locator("[data-state=done]").count(), 6));
  assert.deepEqual((await calls("darkroom")).sort(), [0.2, 0.23, 0.26, 0.29, 0.32, 0.35]);
  assert.deepEqual(errors, []);
  await close();
}]);
jobs.push(["a parent that says no, and a form that is reset", async () => {
  const { page: p, errors, close } = await open("/stage/refusals", { viewport: { width: 900, height: 3600 } });
  const calls = (name) => p.evaluate((n) => globalThis.calls[n] ?? [], name);
  /** Changes every part that takes a value, inside `at`. */
  const change = async (at) => {
    const el = (q) => p.locator(`${at} ${q}`).first();
    await el("[aria-label=Lowest]").press("ArrowRight");
    await el("textarea").press("End");
    await p.keyboard.type("!");
  };
  await change("#no");
  await p.locator("#no [aria-label='Next page']").press("Enter");
  await p.locator("#no .fg-mag button").first().press("Enter");
  await p.keyboard.press("ArrowDown");
  await p.keyboard.press("Enter");
  await p.locator("#no .fg-needle [type=checkbox]").press("Space");
  const asked = await p.evaluate(() => Object.fromEntries(Object.entries(globalThis.calls).filter(([k]) => k !== "done")));
  assert.deepEqual({ ...asked, order: asked.order?.map((l) => l.map((i) => i.id)) }, { range: [[21, 80]], note: ["Kept!"], page: [2], order: [["b", "a"]], filter: [["Dogs"]] }, "each asks once");
  // And each still shows what the parent said.
  const shows = () => p.evaluate(() => {
    const q = (s) => document.querySelector(`#no ${s}`);
    return [q("[aria-label=Lowest]").value, q("textarea").value, q("[aria-current=page]").textContent, q(".fg-mag li").textContent.includes("First"), q(".fg-needle [type=checkbox]").checked];
  });
  await eventually(async () => assert.deepEqual(await shows(), ["20", "Kept", "1", true, false]));

  const sent = () => p.evaluate(() => [...new FormData(document.querySelector("#form"))].map(([k, v]) => `${k}=${v.slice(0, 8)}`).join("&"));
  const first = await sent();
  assert.equal(first, "range=20&range=80&note=Kept&small=3&small=8&sign=");
  assert.match(await p.textContent("#form .fg-stress:nth-of-type(3) .fg-stress-top"), /3 – 8/, "shows what it sends");
  await change("#form");
  await p.locator("#form .fg-needle [type=checkbox]").press("Space");
  await p.locator("#form .fg-sign input[type=text]").press("I");
  await eventually(async () => assert.equal(await sent(), "range=21&range=80&note=Kept!&small=3&small=8&sign=data:ima"));
  await p.locator("[type=reset]").press("Enter");
  await eventually(async () => assert.equal(await sent(), first));
  await eventually(async () => assert.equal(await p.textContent("#form .fg-needle [role=status]"), "All 1"));

  await eventually(async () => assert.equal((await calls("done")).length, 1));
  // Off screen nothing is drawn, and a key press still counts.
  await p.setViewportSize({ width: 900, height: 300 });
  await p.evaluate(() => scrollTo(0, 0));
  await p.waitForTimeout(200);
  await p.locator(".fg-stub button").evaluate((el) => { for (let i = 0; i < 3; i++) el.click(); });
  await p.waitForTimeout(800);
  assert.deepEqual([(await calls("done")).length, (await calls("ticket")).length], [1, 1], "only once");
  assert.deepEqual(errors, []);
  await close();
}]);
jobs.push(["a refused time, knob, paint and like, and a file that comes back", async () => {
  const { page: p, errors, close } = await open("/stage/refusals", { viewport: { width: 900, height: 5600 } });
  const calls = (name) => p.evaluate((n) => globalThis.calls[n] ?? [], name);
  const state = (at) => p.evaluate((q) => ["[aria-label$=ime]", "[aria-label$=evel]", ":checked"].map((s) => document.querySelector(`${q} ${s}`).value), at);
  const change = async (at) => {
    await p.locator(`${at} .fg-sundial [type=range]`).press("ArrowRight");
    await p.locator(`${at} .fg-moire [type=range]`).press("ArrowRight");
    await p.locator(`${at} .fg-fan [type=radio]`).nth(1).press("Space");
  };
  await change("#held");
  await p.click("#held .fg-dandy");
  assert.deepEqual([await calls("time"), await calls("level"), await calls("paint"), await calls("like")], [["10:15"], [41], ["Green"], [true]], "each asks once");
  await eventually(async () => assert.deepEqual([...(await state("#held")), await p.getAttribute("#held .fg-dandy", "aria-pressed")], ["600", "40", "Red", "false"]));

  const sent = () => p.evaluate(() => new URLSearchParams(new FormData(document.querySelector("#again"))).toString());
  await change("#again");
  await eventually(async () => assert.deepEqual([await sent(), await state("#again")], ["time=10%3A15&paint=Green", ["615", "41", "Green"]]));
  await p.evaluate(() => document.querySelector("#again").reset());
  await eventually(async () => assert.deepEqual([await sent(), await state("#again")], ["time=10%3A00&paint=Red", ["600", "40", "Red"]]));

  // Dropped on the tube, refused by the server, and ready to be sent again.
  const drop = () => p.evaluate(() => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File(["x"], "claim.pdf"));
    for (const type of ["dragover", "drop"]) document.querySelector("#tube .fg-tube").dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer }));
  });
  for (const times of [1, 2]) {
    await drop();
    await eventually(async () => assert.deepEqual([(await calls("sent")).length, await p.textContent("#tube [role=status]"), await p.getAttribute("#tube .fg-tube", "data-state")], [times, "It came back. Try again", "back"]));
  }
  assert.deepEqual(errors, []);
  await close();
}]);
jobs.push(["a shader on a machine that falls behind, catches up and rests", async () => {
  const { page: p, close } = await open("/stage/eclipse-toggle");
  await p.addInitScript(() => {
    // Any machine counts as one with a graphics card here, so that only late frames can lower the detail.
    WebGL2RenderingContext.prototype.getExtension = () => null;
    const { viewport } = WebGL2RenderingContext.prototype;
    WebGL2RenderingContext.prototype.viewport = function (x, y, w, h) { globalThis.wide = w; viewport.call(this, x, y, w, h); };
  });
  await p.clock.install();
  await p.reload();
  await p.waitForFunction(() => Object.keys(document.querySelector(".fg-eclipse") ?? {}).some((k) => k.startsWith("__react")));
  if ((await p.getAttribute(".fg-eclipse", "aria-checked")) === "false") await p.click(".fg-eclipse");
  await p.clock.pauseAt(Date.now() + 2000);
  const full = await p.evaluate(() => document.querySelector(".fg-eclipse canvas").width);
  const wide = () => p.evaluate(() => globalThis.wide);
  const frames = async (n, ms) => { for (let i = 0; i < n; i++) await p.clock.fastForward(ms); };
  // The corona drifts for as long as it is dark, so it never rests in between.
  await frames(90, 16);
  assert.equal(await wide(), full, "all of it while frames are on time");
  await frames(60, 33);
  assert.equal(await wide(), full, "and when the browser holds the page to 30 a second");
  // Every drawing takes 14ms from here. Frames are still early enough, so only that can lower the detail.
  await p.evaluate(() => {
    const now = performance.now.bind(performance);
    const { viewport } = WebGL2RenderingContext.prototype;
    let spent = 0;
    globalThis.each = 14;
    performance.now = () => now() + spent;
    WebGL2RenderingContext.prototype.viewport = function (...a) { spent += globalThis.each; viewport.apply(this, a); };
  });
  await frames(50, 16);
  assert.ok(await wide() < full * 0.7, "less when drawing alone takes most of a frame");
  await p.evaluate(() => { globalThis.each = 0; });
  await frames(150, 16);
  assert.equal(await wide(), full, "all of it once drawing is quick again");
  await frames(50, 60);
  assert.ok(await wide() < full * 0.7, "less when they are late");
  await frames(60, 60);
  await p.click(".fg-eclipse");
  await p.clock.runFor(6000);
  assert.equal(await wide(), full, "all of it at rest");
  await p.click(".fg-eclipse");
  await frames(50, 60);
  assert.ok(await wide() < full * 0.7, "less again");
  await p.clock.runFor(4000);
  assert.equal(await wide(), full, "and back while it is still moving");
  await close();
}]);
jobs.push(["a wrong file, a disabled fan, a described field and a chart that changes", async () => {
  const { page: p, errors, close } = await open("/stage/refusals", { viewport: { width: 900, height: 6800 } });
  const drop = (name, type) => p.evaluate(([n, t]) => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File(["x"], n, { type: t }));
    for (const kind of ["dragover", "drop"]) document.querySelector("#tube .fg-tube").dispatchEvent(new DragEvent(kind, { bubbles: true, cancelable: true, dataTransfer }));
  }, [name, type]);
  await drop("run.exe", "application/x-msdownload");
  await eventually(async () => assert.equal(await p.textContent("#tube [role=status]"), "It came back. Try again"));
  await drop("SCAN.PDF", "");
  await eventually(async () => assert.deepEqual(await p.evaluate(() => globalThis.calls.sent), ["SCAN.PDF"], "only the one that fits is sent"));
  await eventually(async () => assert.equal(await p.getAttribute("#tube .fg-tube", "data-state"), "back"));
  await drop("a.png", "image/png");
  await eventually(async () => assert.deepEqual(await p.evaluate(() => globalThis.calls.sent), ["SCAN.PDF", "a.png"]));

  const [why, tip] = (await p.getAttribute("#told", "aria-describedby")).split(" ");
  assert.deepEqual([why, await p.evaluate((id) => document.getElementById(id).textContent, tip)], ["why", "Eight letters"], "the field keeps its own description");

  const lie = () => p.evaluate(() => [...document.querySelectorAll(".off label")].map((el) => el.style.transform));
  const still = await lie();
  const b = await p.locator(".off label").nth(2).boundingBox();
  await p.mouse.move(b.x + b.width - 4, b.y + 30);
  await p.waitForTimeout(300);
  assert.deepEqual(await lie(), still, "a disabled fan lies still");

  // How much is drawn in each group, below the pins.
  const piles = () => p.evaluate(() => {
    const c = document.querySelector("#pour canvas"), [w, h] = [Math.floor(c.width / 3), Math.floor(c.height * 0.5)];
    return [0, 1, 2].map((i) => c.getContext("2d").getImageData(i * w, h, w, c.height - h).data.reduce((sum, v, k) => (k % 4 === 3 ? sum + v : sum), 0));
  });
  const settled = () => eventually(async () => { const was = await piles(); await p.waitForTimeout(350); assert.deepEqual(await piles(), was, "the balls come to rest"); }, 9000);
  await settled();
  const [few, most, half] = await piles();
  assert.ok(most > half * 1.4 && half > few * 1.3, `200, 800 and 400 look different: ${[few, most, half]}`);
  const jumped = await jump(p, "#pour button", [900]);
  await settled();
  const then = await piles();
  assert.ok(jumped < 0.5, `the balls already there stay: ${jumped.toFixed(2)} changed in one frame`);
  assert.ok(then[2] > half * 1.3 && Math.abs(then[0] - few) < few * 0.05, `only the third pile grows: ${then}`);
  assert.deepEqual(errors, []);
  await close();
}]);
jobs.push(["a letter clicked twice, a new tape and new ink", async () => {
  const { page: p, errors, close } = await open("/stage/refusals", { viewport: { width: 900, height: 3600 } });
  const calls = (name) => p.evaluate((n) => globalThis.calls[n] ?? [], name);
  await p.click("#open");
  await eventually(async () => assert.equal(await p.locator(".fg-letter-panel").count() + !(await p.isVisible("#pay")), 0));
  await p.dblclick("#pay");
  await eventually(async () => assert.equal(await p.evaluate(() => document.querySelector("dialog").open), false));
  assert.equal((await calls("pay")).length, 1, "a double click counts once");

  const pad = await p.locator("#ink .fg-sign-pad").boundingBox();
  await p.mouse.move(pad.x + 60, pad.y + 60);
  await p.mouse.down();
  await p.mouse.move(pad.x + 300, pad.y + 90, { steps: 20 });
  await p.mouse.up();
  await p.click(".fg-reel button");
  await eventually(async () => assert.deepEqual(await calls("playing"), [true]));
  await p.waitForTimeout(2500); // until the ink is dry
  await p.click("#change");
  await eventually(async () => assert.deepEqual([await calls("playing"), await p.getAttribute(".fg-reel button", "aria-label")], [[true, false], "Play"]));
  await eventually(async () => assert.ok(await p.evaluate(() => { const c = document.querySelector("#ink canvas"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let [red, all] = [0, 0]; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) (all++, (red += d[i] > 150)); return all > 50 && red > all * 0.8; }), "dry ink takes the new colour"));
  assert.deepEqual(errors, []);
  await close();
}]);
jobs.push(["props that change later are drawn", async () => {
  const { page: p, close } = await open("/stage/checks", { viewport: { width: 900, height: 1500 }, reducedMotion: "reduce" });
  const look = () => p.evaluate(() => Object.fromEntries(["frost", "iron", "calendar"].map((id) => [id, document.querySelector(`#${id} canvas`).toDataURL()])));
  await p.waitForTimeout(700);
  const before = await look();
  await p.locator("#change").press("Enter");
  await eventually(async () => {
    const after = await look();
    assert.deepEqual(Object.keys(after).filter((k) => after[k] === before[k]), [], "still showing the old props");
  });
  await sharp(p, ":is(#frost,#iron,#calendar)");
  await close();
}]);

for (const slug of slugs)
  jobs.push([`/c/${slug} at 360px`, async () => {
    const { page, errors, close } = await open(`/c/${slug}`, { viewport: { width: 360, height: 740 } });
    assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 360, "scrolls sideways");
    assert.equal(await page.locator("h1").count(), 1);
    const [title, desc] = await page.evaluate(() => [document.title, document.querySelector("meta[name=description]").content]);
    assert.ok(title.length <= 70 && desc.length <= 165, `long title or description: ${title}`);
    JSON.parse(await page.locator("script[type='application/ld+json']").textContent());
    assert.deepEqual(errors, []);
    await close();
  }]);

for (const width of [360, 820, 1440])
  jobs.push([`home at ${width}px`, async () => {
    const { page, errors, close } = await open("/", { viewport: { width, height: 900 } });
    // Every tile, however many pages of them there are.
    while (await page.isVisible("#more")) await page.locator("#more button").press("Enter");
    assert.equal((await shown(page)).length, slugs.length);
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < height; y += 500) {
      await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y);
      await page.waitForTimeout(120);
    }
    await eventually(async () => assert.equal(await page.locator("astro-island[ssr]").count(), 0));
    assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= width, "scrolls sideways");
    await page.waitForTimeout(1500);
    const over = await page.evaluate(() => [...document.querySelectorAll(".tile")].filter((t) => {
      const end = [...t.querySelectorAll("astro-island > *")].filter((el) => el.checkVisibility() && !el.matches("dialog")).map((el) => el.getBoundingClientRect().bottom);
      return Math.max(...end) > t.querySelector(".tag").getBoundingClientRect().top;
    }).map((t) => t.dataset.slug));
    assert.deepEqual(over, [], "too tall for a tile, so they cover their own caption");
    assert.deepEqual(errors, []);
    await close();
  }]);

jobs.push(["hero does not flash", async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 850 } });
  const p = await context.newPage();
  // Looks right after every frame, at what that frame showed.
  await p.addInitScript(() => {
    globalThis.seen = [];
    const look = () => {
      const [c, ball] = document.querySelectorAll(".filings canvas");
      if (c?.width > 300) {
        const px = c.getContext("2d").getImageData(0, 150, c.width, 160).data;
        let ink = 0;
        for (let i = 3; i < px.length; i += 4) ink += px[i];
        globalThis.seen.push({ ink, wide: c.width > 1000, lost: !!ball.style.width && !ball.style.transform });
      }
      requestAnimationFrame(() => { const m = new MessageChannel(); m.port1.onmessage = look; m.port2.postMessage(0); });
    };
    look();
  });
  await p.goto(base);
  await p.waitForTimeout(3200);
  await p.setViewportSize({ width: 1265, height: 850 });
  await p.waitForTimeout(600);
  const seen = await p.evaluate(() => globalThis.seen);
  assert.ok(seen.length > 60 && seen.at(-1).ink > 0, "nothing was drawn");
  assert.ok(!seen.some((s) => s.lost), "the ball shows in the corner");
  const full = seen.findIndex((s) => s.ink > 0) + 30;
  const loss = Math.max(...seen.slice(full + 1).map((s, i) => 1 - s.ink / seen[full + i].ink));
  assert.ok(loss < 0.15, `${Math.round(loss * 100)}% of the ink went in one frame`);
  // A word that starts on a phone and gets wider is as full as one that starts wide. A slow machine thins it out after
  // the first second, so this widens it before that and takes the most ink of any frame.
  const inkiest = () => p.evaluate(() => Math.max(...globalThis.seen.filter((s) => s.wide).map((s) => s.ink)));
  const wide = await inkiest();
  await p.setViewportSize({ width: 390, height: 850 });
  await p.goto(base);
  await p.waitForFunction(() => globalThis.seen.length > 1);
  await p.setViewportSize({ width: 1280, height: 850 });
  await eventually(async () => {
    const widened = (await inkiest()) / wide;
    assert.ok(widened > 0.6, `only ${Math.round(widened * 100)}% of the ink after getting wider`);
  }, 10000);
  await context.close();
}]);
jobs.push(["selected text shows on light and dark", async () => {
  const { page: p, close } = await open("/");
  const marks = await p.evaluate(() => [".tile[data-slug=ferrofluid-button] .tag p", ".tile[data-slug=prism-slider] .tag p", ".agents h2", ".agents pre code", ".agents .btn.light"].map((q) => {
    const el = document.querySelector(q), { backgroundColor, color } = getComputedStyle(el, "::selection");
    return [backgroundColor, color].map((c) => (c.match(/[\d.]+/g).slice(0, 3).reduce((a, n) => a + +n, 0) > 380 ? "light" : "dark")).join(" under ");
  }));
  assert.deepEqual(marks, ["dark under light", "light under dark", "light under dark", "light under dark", "dark under light"]);
  await close();
  const dark = await open("/c/blown-fuse");
  assert.deepEqual(await dark.page.evaluate(() => [getComputedStyle(document.querySelector(".big")).backgroundColor, getComputedStyle(document.querySelector(".fg-fuse-title"), "::selection").backgroundColor]), ["rgb(23, 24, 28)", "rgb(242, 241, 238)"], "a dark part on its own page");
  await dark.close();
  // The letters you see are drawn. The ones in the field have to stay hidden, whatever colour the page gives selected text.
  const press = await open("/c/letterpress-field");
  assert.equal(await press.page.evaluate(() => getComputedStyle(document.querySelector(".fg-press input"), "::selection").color), "rgba(0, 0, 0, 0)");
  await press.close();
}]);
jobs.push(["search words", () => {
  const { find, meant } = finder(catalog.map((p) => ({ slug: p.slug, type: p.type.toLowerCase(), ...wordsOf(p) })));
  const slugsFor = (q, type = "") => find(q, type).map((p) => p.slug);
  for (const [q, slug] of Object.entries({ slider: "prism-slider", SLIDERS: "prism-slider", "dark mode": "eclipse-toggle", datepicker: "highlighter-calendar", spinner: "chladni-loader", password: "rope-password", "api key": "fogged-secret", dropdown: "membrane-menu", "check box": "wax-seal", wizard: "chroma-stepper", quantity: "barrier-stepper", graph: "harp-chart", "progress bar": "frost-progress", upload: "tube-upload", "upload percent": "frost-progress", modal: "folded-letter", pagination: "fore-edge", "date range": "highlighter-calendar", Notifications: "vellum-toasts" }))
    assert.ok(slugsFor(q).includes(slug), `"${q}" does not find ${slug}`);
  for (const p of catalog) assert.ok(slugsFor(p.name)[0] === p.slug && slugsFor(p.role).includes(p.slug), `${p.name} is not found by its name and role`);
  assert.equal(slugsFor("").length, catalog.length);
  assert.deepEqual(slugsFor("zzz"), []);
  assert.deepEqual(slugsFor("", "inputs"), catalog.filter((p) => p.type === "Inputs").map((p) => p.slug));
  assert.deepEqual(slugsFor("slider", "buttons"), []);
  for (const [q, word] of Object.entries({ swich: "switch", calender: "calendar", silder: "slider", siwtch: "switch", laoder: "loader", "progres bar": "", tosat: "toast", modal: "", tooltip: "", zzz: "", ab: "", slider: "" }))
    if (word || !find(q).length) assert.ok(meant(q) === word || (!word && find(meant(q)).length), `"${q}" suggests "${meant(q)}"`);
  for (const q of ["modal", "tooltip", "dropdown", "accordion"]) assert.equal(meant(q), "", `"${q}" needs no correction`);
}]);

jobs.push(["help when a search finds nothing", async () => {
  const { page: p, errors, close } = await open("/?q=swich&view=list");
  await p.click("#hint");
  assert.ok(await p.isVisible("#list a:has-text('Mercury Switch')"), "a suggestion keeps the list view");
  await p.check("[name=view][value='']");
  assert.ok((await shown(p)).includes("mercury-switch"));
  assert.match(p.url(), /q=switch/);
  await p.check("[name=type][value=buttons]");
  await p.fill("#finder [name=q]", "slider");
  await p.click("#hint:has-text('other types')");
  assert.ok((await shown(p)).includes("prism-slider"));
  await p.fill("#finder [name=q]", "chatbot");
  assert.ok(await p.isHidden("#hint"));
  await p.click(".try >> text=toast");
  assert.ok((await shown(p)).includes("vellum-toasts"));
  assert.deepEqual(errors, []);
  await close();
}]);
jobs.push(["copy button is clear of the code on a phone", async () => {
  const { page: p, close } = await open("/c/prism-slider", { viewport: { width: 390, height: 844 } });
  const button = await p.locator(".file .round").first().boundingBox();
  const line = await p.locator(".file .line").first().boundingBox();
  assert.ok(button.y + button.height <= line.y, "the button covers the first line");
  await close();
}]);
jobs.push(["code boxes have the slim scrollbar", async () => {
  // Playwright hides scrollbars unless told not to.
  const shown = await chromium.launch({ channel: "chrome", ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    for (const [path, sel] of [["/", ".agents pre"], ["/c/prism-slider", "details pre"]]) {
      const p = await shown.newPage();
      await p.goto(base + path);
      const [bar, button, inner] = await p.locator(sel).first().evaluate((el) => {
        const box = el.closest("details");
        if (box) box.open = true;
        const round = el.parentElement.querySelector(".round").getBoundingClientRect();
        return [el.offsetWidth - el.clientWidth, round.right, el.getBoundingClientRect().left + el.clientWidth];
      });
      assert.equal(bar, 10, path);
      if (path !== "/") assert.ok(button <= inner, "the copy button sits on the scrollbar");
    }
  } finally {
    await shown.close();
  }
}]);
jobs.push(["a part moves to its page and back", async () => {
  // Playwright switches off the cache that the back button uses, and the way back needs it.
  const kept = await chromium.launch({ channel: "chrome", ignoreDefaultArgs: ["--disable-back-forward-cache"] });
  try {
    for (const [path, row, names, reducedMotion, older] of [["/", ".tile", ["part", "sheet"], "no-preference"], ["/?view=list", "tr", ["sheet"], "no-preference"], ["/", ".tile", [], "reduce"], ["/", ".tile", [], "no-preference", true]]) {
      const context = await kept.newContext({ viewport: { width: 1200, height: 800 }, reducedMotion });
      const p = await context.newPage();
      const errors = [], moves = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.exposeFunction("moved", (list) => moves.push(list));
      // Safari before 26.2 has no Navigation API.
      if (older) await p.addInitScript(() => delete globalThis.navigation);
      await p.addInitScript(() => addEventListener("pagereveal", async (e) => {
        await e.viewTransition?.ready.catch(() => {});
        globalThis.moved([...new Set(document.getAnimations().map((a) => a.effect.pseudoElement?.match(/^::view-transition-group\((?!root)(.+)\)/)?.[1]).filter(Boolean))].sort());
      }));
      const arrives = async (list, why) => {
        await eventually(async () => assert.equal(moves.length, 1, why));
        assert.deepEqual(moves.pop(), list, why);
        await eventually(async () => assert.equal(await p.locator("[style*=view-transition-name]").count(), 0, "names are taken off again"));
      };
      await p.goto(base + path);
      await arrives([], "nothing moves on a first visit");
      const link = p.locator(`${row}[data-slug=prism-slider] a`).first();
      await link.scrollIntoViewIfNeeded();
      const from = await p.evaluate(() => scrollY);
      await link.click();
      await arrives(names, `${path} to the part, ${reducedMotion}`);
      assert.equal(await p.evaluate(() => typeof navigation), older ? "undefined" : "object");
      // Keys that open nothing do not count.
      for (const k of ["Enter", "Meta+c"]) await p.locator(".big input").press(k);
      await p.goBack({ waitUntil: "commit" });
      await arrives(names, `back to ${path}, ${reducedMotion}`);
      assert.equal(await p.evaluate(() => scrollY), from, "back where you were");
      await link.press("Enter");
      await arrives([], "a key opens the page at once");
      await p.goBack({ waitUntil: "commit" });
      await arrives(names, `back again to ${path}, ${reducedMotion}`);
      await link.click();
      await arrives(names, `${path} to the part again, ${reducedMotion}`);
      for (const next of [".near a", ".foot a[href='/about']"]) {
        await p.locator(next).first().click();
        await arrives([], "other pages open as usual");
      }
      assert.deepEqual(errors, []);
      await context.close();
    }
  } finally {
    await kept.close();
  }
}]);
jobs.push(["markdown for agents at the same address", async () => {
  for (const [accept, yes] of [["text/markdown", true], ["text/markdown, text/html, */*", true], ["text/html;q=0.8, text/markdown;q=0.5", false], ["text/markdown;q=0", false], ["text/html,application/xhtml+xml,*/*;q=0.8", false], ["*/*", false], [null, false]])
    assert.equal(wantsMarkdown(accept), yes, String(accept));
  const ask = (path, init = {}) => middleware(new Request(base + path, { headers: { accept: "text/markdown" }, ...init }));
  for (const [path, words] of Object.entries({ "/": "# Fidget", "/about": "# About Fidget", "/c/prism-slider": "# Prism Slider", "/privacy/": "# Privacy" })) {
    const res = await ask(path);
    assert.equal(res.status, 200, path);
    assert.match(res.headers.get("content-type"), /^text\/markdown/);
    assert.equal(res.headers.get("vary"), "Accept");
    assert.ok((await res.text()).startsWith(words), path);
  }
  const lost = await ask("/c/nothing");
  assert.equal(lost.status, 404);
  assert.match(await lost.text(), /llms\.txt/);
  assert.equal(await ask("/", { headers: { accept: "text/html" } }), undefined);
  assert.equal(await ask("/", { method: "POST" }), undefined);
  const down = createServer((_, res) => res.writeHead(503).end("busy")).listen(0);
  await once(down, "listening");
  assert.equal(await middleware(new Request(`http://localhost:${down.address().port}/about`, { headers: { accept: "text/markdown" } })), undefined, "an outage is not a missing page");
  down.close();
}]);

const shown = (p) => p.evaluate(() => [...document.querySelectorAll(".tile:not([hidden])")].map((t) => t.dataset.slug));
/** So many pages of tiles are on show, and at most a row more each, which fills the last one. */
const fills = (list, pages = 1) => assert.ok(list.length >= PAGE * pages && list.length <= (PAGE + 6) * pages, `${list.length} tiles`);
const halves = (p) => p.evaluate(() => [...document.querySelectorAll(".cell")].filter((c) => c.querySelectorAll(".tile[hidden]").length === 1 && c.children.length === 2).length);
jobs.push(["finder", async () => {
  const { page: p, errors, close } = await open("/", { viewport: { width: 1440, height: 900 } });
  fills(await shown(p));
  await p.keyboard.press("/");
  await p.keyboard.type("dark mode");
  assert.deepEqual(await shown(p), ["eclipse-toggle"]);
  await p.click("#wipe");
  await eventually(async () => fills(await shown(p)));
  assert.ok(await p.evaluate(() => document.activeElement.name === "q"), "clearing keeps you in the search");
  assert.equal(await halves(p), 0, "a page never ends in the middle of a pair");
  // The marker ends up exactly on the chosen type.
  await p.locator("[name=type][value='']").focus();
  await p.keyboard.press("ArrowRight");
  await eventually(async () => {
    const [marker, label] = await p.evaluate(() => [".marker", "label:has(:checked)"].map((q) => document.querySelector(`.track ${q}`)).map((el) => [el.offsetLeft, el.offsetWidth]));
    assert.deepEqual(marker, label);
    assert.equal(await p.isChecked("[name=type][value=buttons]"), true);
  });
  const settling = () => p.evaluate(() => document.getAnimations().filter((a) => a.constructor === Animation && a.effect.getTiming().duration === 180).length);
  assert.equal(await settling(), 0, "keyboard filtering must be instant");
  await p.click(".tile:not([hidden]) .round");
  await eventually(async () => assert.equal(await p.textContent("#said"), "Copied"));
  assert.match(await p.evaluate(() => navigator.clipboard.readText()), new RegExp(`^npx shadcn@latest add .*${catalog.find((c) => c.type === "Buttons").slug}\\.json$`));
  await p.check("[name=type][value='']");
  await p.fill("[name=q]", "");
  await p.locator("[name=q]").focus();
  await p.keyboard.type("zzz");
  assert.deepEqual(await shown(p), []);
  await p.click("text=Show all components");
  await eventually(async () => fills(await shown(p)));
  await p.check("[name=type][value=inputs]");
  await p.check("[name=view][value=list]");
  const address = p.url();
  assert.match(address, /type=inputs&view=list/);
  assert.deepEqual(errors, []);
  await close();
  const again = await open(address.replace(base, "") + "#parts", { viewport: { width: 390, height: 800 } });
  assert.ok(await again.page.isVisible("#list a:has-text('Prism Slider')"));
  assert.ok(await again.page.isHidden("#list a:has-text('Harp Chart')"));
  assert.ok(Math.abs(await again.page.evaluate(() => document.querySelector("#finder").getBoundingClientRect().top)) < 2, "a shared link lands on the results");
  await again.close();
}]);
jobs.push(["caption opens the page on a phone", async () => {
  const { page: p, close } = await open("/", { viewport: { width: 390, height: 844 }, hasTouch: true });
  await p.locator(".tile .tag p").first().scrollIntoViewIfNeeded();
  const b = await p.locator(".tile .tag p").first().boundingBox();
  await p.touchscreen.tap(b.x + 30, b.y + b.height / 2);
  await p.waitForURL(`**/c/${slugs[0]}`);
  await close();
}]);
const crowd = async (width) => {
  // The same page with the sheet repeated ten times, the way the build would write it.
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const p = await context.newPage();
  await p.route(`${base}/`, async (route) => {
    const res = await route.fetch();
    let n = 0;
    const body = (await res.text()).replace(/(<div id="sheet"[^>]*>)([\s\S]*?)(<\/div>\s*<div id="more")/, (_, a, sheet, b) => a + sheet.repeat(10).replace(/<article class="tile"/g, (m) => (++n > PAGE ? `${m} hidden` : m)) + b);
    await route.fulfill({ response: res, body });
  });
  await p.goto(`${base}/`);
  const many = slugs.length * 10;
  fills(await shown(p));
  await p.waitForTimeout(800);
  assert.ok((await p.locator(".tile[hidden] astro-island:not([ssr])").count()) === 0, "hidden tiles must not load");
  // The row behind the button is made of pictures, and stands where the real one will.
  const place = (sel) => p.evaluate((s) => [...document.querySelectorAll(s)].map((c) => c.getBoundingClientRect()).filter((r, _, all) => r.width && r.top === all[0].top).map((r) => [Math.round(r.left), Math.round(r.width)]), sel);
  const peek = await place(".peek .cell");
  assert.ok(peek.length && (await p.locator(".peek :is(a,button,input,astro-island)").count()) === 0, "nothing to press or load behind the button");
  await p.evaluate(() => document.querySelectorAll("#sheet .cell").forEach((c) => c.setAttribute(c.offsetWidth ? "data-was" : "data-next", "")));
  const boxes = () => p.evaluate(() => [...document.querySelectorAll("[data-was]")].map((c) => [c.offsetLeft, c.offsetTop, c.offsetWidth, c.offsetHeight].join()));
  const were = await boxes();
  await p.click("#more button");
  assert.deepEqual(await boxes(), were, "nothing on show moves when more arrive");
  const two = (await shown(p)).length;
  fills(await shown(p), 2);
  assert.match(await p.innerText("#more"), new RegExp(`${two} of ${many}`));
  assert.deepEqual(await place("#sheet [data-next]"), peek);
  // No holes: every row reaches both edges.
  const rows = await p.evaluate(() => Object.values(Object.groupBy([...document.querySelectorAll(".cell")].filter((c) => c.offsetWidth).map((c) => c.getBoundingClientRect()), (r) => Math.round(r.top))).map((r) => [Math.min(...r.map((b) => b.left)), Math.max(...r.map((b) => b.right)), r.length]));
  assert.ok(rows.every(([l, r, n]) => l < 2 && r > width - 2 && n < 4), JSON.stringify(rows));
  await p.fill("#finder [name=q]", "slider");
  assert.ok(await p.isHidden("#more"));
  await context.close();
};
// One after the other, because pages this long slow down whatever else is being tested.
jobs.push(["finder with 200 components", async () => { for (const width of [1440, 1024, 390]) await crowd(width); }]);

jobs.push(["links, registry and agent files", async () => {
  const text = async (path) => {
    const res = await fetch(base + path);
    assert.equal(res.status, 200, path);
    return res.text();
  };
  const seen = new Set();
  for (const from of ["/", "/about", "/privacy", ...slugs.map((s) => `/c/${s}`)])
    for (const [, href] of (await text(from)).matchAll(/<(?:a|link)\b[^>]*?href="(\/[^"#]*)/g)) seen.add(href);
  await Promise.all([...seen].map(text));
  const registry = JSON.parse(await text("/r/registry.json"));
  assert.equal(registry.items.length, slugs.length);
  const llms = await text("/llms.txt");
  // Everything the agent files and the sitemap point at has to be there.
  const own = new RegExp(`(?:http://localhost:4321|${base})(/[^\\s)<"\`]*)`, "g");
  const map = await text("/sitemap.xml");
  for (const from of [llms, map, await text("/404.md"), await text("/.well-known/agent-skills/index.json")]) for (const [, path] of from.matchAll(own)) if (path !== "/r/") await text(path);
  assert.ok(map.match(/<loc>/g).length >= slugs.length + 3);
  assert.ok(!map.includes("/stage/"));
  const skill = JSON.parse(await text("/.well-known/agent-skills/index.json")).skills[0];
  assert.equal(skill.digest, `sha256:${createHash("sha256").update(await text("/.well-known/agent-skills/fidget/SKILL.md")).digest("hex")}`);
  // Crawlers that do not run scripts still get the words.
  for (const path of ["/", "/about", "/privacy", "/c/prism-slider"]) {
    const html = await text(path);
    assert.ok(/<h1/.test(html) && html.replace(/<(script|style)[\s\S]*?<\/\1>|<[^>]+>/g, " ").replace(/\s+/g, " ").length > 700, `${path} is thin without scripts`);
  }
  for (const file of ["favicon.ico", "apple-touch-icon.png", "icon.svg"]) await text(`/${file}`);
  for (const [slug, words] of Object.entries({ "ferrofluid-button": ["any other `<button>` attribute"], "letterpress-field": ["any other `<input>` attribute"], "highlighter-calendar": ["type DateRange = { start: string | null; end: string | null };"], "vellum-toasts": ["function toast(title: string", "function dismiss(id: number)"] }))
    for (const w of words) assert.ok((await text(`/c/${slug}.md`)).includes(w), `${slug}.md does not say ${w}`);
  for (const slug of slugs) {
    const item = JSON.parse(await text(`/r/${slug}.json`));
    for (const [, name] of item.files[0].content.matchAll(/"@\/lib\/([\w-]+)"/g)) assert.ok(item.files.some((f) => f.path === `lib/${name}.ts`), `${slug} is missing lib/${name}`);
    assert.ok(item.files.every((f) => f.content.length > 500));
    assert.ok(llms.includes(`/c/${slug}.md`));
    const md = await text(`/c/${slug}.md`);
    for (const row of md.matchAll(/^\| `(\w+)`.* \| (.*) \|$/gm)) assert.ok(row[2].trim(), `${slug}: prop ${row[1]} has no notes`);
    for (const file of [`og/${slug}.png`, `thumb/${slug}.webp`]) assert.equal((await fetch(`${base}/${file}`)).status, 200, file);
  }
}]);

// `node scripts/test.mjs finder` runs only the checks with that in their name, against the last build.
if (process.argv[2]) jobs.splice(0, Infinity, ...jobs.filter(([name]) => name.includes(process.argv[2])));
assert.ok(jobs.length, "no check has that name");
const total = jobs.length;
// Every page draws, so more pages than cores would starve the checks that watch the clock.
const run = (list, pages) => Promise.all(Array.from({ length: pages }, async () => {
  for (let job; (job = list.shift()); )
    try { await job[1](); passed++; } catch (e) { failures.push(`${job[0]}: ${e.message.split("\n").slice(0, 6).join(" ")} ${e.stack.match(/(parts|scripts)\/[^\s)]*(drive|test)\.mjs:\d+/)?.[0] ?? ""}`); }
}));
// The browser drops a move between pages when it is too busy, so that one waits until the rest are done.
const last = jobs.filter(([name]) => name === "a part moves to its page and back");
await run(jobs.filter((job) => !last.includes(job)), Math.min(6, availableParallelism()));
await run(last, 1);
await browser.close();
await server.stop();
console.log(`${passed} of ${total} passed`);
if (failures.length) { console.log(failures.join("\n")); process.exit(1); }
