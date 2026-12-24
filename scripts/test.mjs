// Behaviour checks against the production build. Run `pnpm test` (builds first).
// Node reads the catalogue's TypeScript directly, which needs version 22.18 or newer.
import { preview } from "astro";
import { chromium } from "playwright";
import { once } from "node:events";
import { readdirSync } from "node:fs";
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { catalog } from "../src/data/catalog.ts";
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
  return { page, errors, res, close: () => context.close() };
}
const eventually = async (fn, ms = 4500) => {
  for (const end = Date.now() + ms; ; await new Promise((r) => setTimeout(r, 60)))
    try { return await fn(); } catch (e) { if (Date.now() > end) throw e; }
};
const attr = (p, sel, name) => p.locator(sel).first().getAttribute(name);
const key = (p, sel, k) => p.locator(sel).first().press(k);

// Keyboard only wherever the part has keyboard behaviour. Each runs twice: normally and with reduced motion.
const parts = {
  "mercury-switch": async (p) => {
    await key(p, "[role=switch]", "Space");
    await eventually(async () => assert.equal(await attr(p, "[role=switch]", "aria-checked"), "true"));
  },
  "eclipse-toggle": async (p) => {
    await key(p, "[role=switch]", "Enter");
    await eventually(async () => assert.equal(await attr(p, "[role=switch]", "aria-checked"), "true"));
    await eventually(async () => assert.equal(await p.locator(".demo-sky[data-dark]").count(), 1));
  },
  "ferrofluid-button": async (p) => {
    await p.evaluate(() => document.querySelector("button").addEventListener("click", () => (window.pressed = true)));
    await key(p, "button", "Enter");
    assert.ok(await p.evaluate(() => window.pressed));
  },
  "crystal-button": async (p) => {
    const button = p.locator("button").first();
    await button.focus();
    await p.keyboard.down("Space");
    await p.waitForTimeout(250);
    await p.keyboard.up("Space");
    await p.waitForTimeout(150);
    assert.match(await button.innerText(), /Hold to delete/, "a short press must not confirm");
    await p.keyboard.down("Space");
    await eventually(async () => assert.match(await p.locator("body").innerText(), /Workspace deleted/));
    await p.keyboard.up("Space");
  },
  "prism-slider": async (p) => {
    await key(p, "[type=range]", "ArrowRight");
    assert.equal(await p.inputValue("[type=range]"), "39");
  },
  "lenticular-compare": async (p) => {
    await key(p, "[type=range]", "End");
    assert.match(await attr(p, "[type=range]", "aria-valuetext"), /night/);
  },
  "harp-chart": async (p) => {
    await key(p, "[type=range]", "ArrowLeft");
    assert.equal(await attr(p, "[type=range]", "aria-valuetext"), "Jul: 5,410");
    assert.equal(await p.innerText("output"), "5,410");
  },
  "highlighter-calendar": async (p) => {
    await key(p, "[aria-label*='11 March'], [aria-label*='March 11']", "Enter");
    const on = (day) => eventually(async () => assert.match(await p.evaluate(() => document.activeElement.ariaLabel ?? ""), new RegExp(`\\b${day}\\b`)));
    await p.keyboard.press("ArrowDown");
    await on(18);
    await p.keyboard.press("ArrowRight");
    await on(19);
    await p.keyboard.press("Enter");
    await eventually(async () => assert.equal(await p.locator("[aria-pressed=true]").count(), 9));
    await key(p, "[aria-label='Next month']", "Enter");
    await eventually(async () => assert.match(await p.innerText("header strong"), /April 2027/));
    // A range across months is inked on every one of its days in both months, whichever end is picked first.
    const go = (name) => p.click(`[aria-label='${name} month']`);
    const pick = (n) => p.locator(".fg-high-days button").nth(n - 1).click();
    const inked = (from, to) => eventually(async () => {
      const got = await p.evaluate(() => {
        const c = document.querySelector("canvas");
        const [g, box, k] = [c.getContext("2d"), c.getBoundingClientRect(), c.width / c.offsetWidth];
        const ink = (r, x) => g.getImageData((r.left + r.width * x - box.left) * k, (r.top + r.height / 2 - box.top) * k, 1, 1).data[3] > 100;
        return [...document.querySelectorAll(".fg-high-days button")].map((b, i) => [i + 1, b.getBoundingClientRect()]).filter(([, r]) => ink(r, 0.25) && ink(r, 0.5) && ink(r, 0.75)).map(([n]) => n);
      });
      assert.deepEqual(got, Array.from({ length: to - from + 1 }, (_, i) => from + i));
    });
    for (const flip of [false, true]) {
      if (flip) { await pick(10); await go("Previous"); await pick(24); await inked(24, 31); await go("Next"); await inked(1, 10); }
      else { await go("Previous"); await pick(24); await go("Next"); await pick(10); await inked(1, 10); await go("Previous"); await inked(24, 31); await go("Next"); }
    }
    // May needs a sixth row.
    await key(p, "[aria-label='Next month']", "Enter");
    await eventually(async () => assert.match(await p.innerText("header strong"), /May 2027/));
    await sharp(p);
  },
  "darkroom-image": async (p) => {
    await eventually(async () => assert.equal(await attr(p, ".fg-dark", "data-state"), "done"), 9000);
    assert.match(await attr(p, "img", "alt"), /Tetons/);
  },
  "raking-nav": async (p) => {
    await key(p, "a:has-text('Visit')", "Enter");
    await eventually(async () => assert.equal(await p.innerText("[aria-current=page]"), "Visit"));
  },
  "chladni-loader": async (p) => {
    assert.equal(await p.locator("[role=status]").textContent().then((t) => t.includes("Loading your library")), true);
  },
  "fogged-secret": async (p) => {
    const before = await attr(p, "button", "aria-pressed");
    await key(p, "button", "Enter");
    await eventually(async () => assert.notEqual(await attr(p, "button", "aria-pressed"), before));
  },
  "focus-tabs": async (p) => {
    await key(p, "[role=tab][aria-selected=true]", "End");
    await eventually(async () => assert.match(await p.innerText("[role=tab][aria-selected=true]"), /Landscapes/));
    await eventually(async () => assert.match(await p.innerText("[role=tabpanel]:not([inert])"), /cotton paper/));
  },
  "barrier-stepper": async (p) => {
    await key(p, "[role=spinbutton]", "ArrowUp");
    assert.equal(await attr(p, "[role=spinbutton]", "aria-valuenow"), "5");
    await key(p, "[role=spinbutton]", "End");
    assert.equal(await attr(p, "[role=spinbutton]", "aria-valuenow"), "24");
    assert.ok(await p.locator("[aria-label^=More]").isDisabled());
    await p.locator("[aria-label^=Fewer]").click();
    await eventually(async () => assert.equal(await attr(p, "[role=spinbutton]", "aria-valuenow"), "23"));
  },
  "carbon-copy": async (p) => {
    await key(p, "button", "Enter");
    await eventually(async () => assert.equal(await p.locator("[role=status]").textContent(), "Copied"));
    assert.equal(await p.evaluate(() => navigator.clipboard.readText()), "pnpm add @studio/tokens");
  },
  "chroma-stepper": async (p) => {
    await key(p, "[aria-label^=Payment]", "Enter");
    await eventually(async () => assert.match(await attr(p, "[aria-current=step]", "aria-label"), /^Payment/));
  },
  "iron-filings": async (p) => {
    await key(p, "input[value=year]", "ArrowRight");
    assert.ok(await p.isChecked("input[value=life]"));
  },
  "vellum-toasts": async (p) => {
    await p.click("text=Charge card");
    await p.waitForSelector("[role=alert]:has-text('Card declined')");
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
  },
  "letterpress-field": async (p) => {
    await p.fill("input", "Ada");
    assert.equal(await p.locator(".fg-press-view").textContent(), "Ada");
    await p.fill("input", "");
    assert.equal(await p.locator(".fg-press-view").textContent(), "Your names");
  },
  "frost-progress": async (p) => {
    // Redrawing the whole pane while it melted once crashed graphics drivers. This demo runs to 100 and back to 0.
    const worst = await p.evaluate(async () => {
      const { stroke } = CanvasRenderingContext2D.prototype;
      let [n, most, low, last] = [0, 0, false, 0];
      CanvasRenderingContext2D.prototype.stroke = function (...a) { n++; return stroke.apply(this, a); };
      for (const end = performance.now() + 16000; performance.now() < end && !low; ) {
        const was = +document.querySelector("[role=progressbar]").ariaValueNow;
        n = 0;
        await new Promise(requestAnimationFrame);
        if (was < last - 50) { for (let i = 0; i < 40; i++) { most = Math.max(most, n); n = 0; await new Promise(requestAnimationFrame); } low = true; }
        last = Math.max(last, was);
      }
      return { most, low };
    });
    assert.ok(worst.low, "never melted");
    if (!(await p.evaluate(() => matchMedia("(prefers-reduced-motion:reduce)").matches))) assert.ok(worst.most < 1500, `${worst.most} strokes in a frame`);
    await eventually(async () => assert.ok(+(await attr(p, "[role=progressbar]", "aria-valuenow")) > 34));
  },
};
assert.deepEqual(Object.keys(parts).sort(), [...slugs].sort(), "every component has a check");
for (const dir of ["src/components/fidget", "src/demos"])
  assert.deepEqual(readdirSync(dir).map((f) => f.replace(".tsx", "")).sort(), [...slugs].sort(), `${dir} and the catalogue list the same components`);

/** Every canvas has exactly as many pixels as the box it is shown in. */
const sharp = (p, within = "") => eventually(async () => {
  const off = await p.evaluate((q) => [...document.querySelectorAll(`${q} canvas`)].map((c) => [c.width, c.height, c.offsetWidth * devicePixelRatio, c.offsetHeight * devicePixelRatio]).filter(([w, h, W, H]) => Math.abs(w - W) > 1 || Math.abs(h - H) > 1), within);
  assert.deepEqual(off, [], "canvas pixels, then the box they are stretched over");
});

const jobs = [];
for (const slug of slugs)
  for (const reducedMotion of ["no-preference", "reduce"])
    jobs.push([`${slug} (${reducedMotion})`, async () => {
      const { page, errors, close } = await open(`/stage/${slug}`, { reducedMotion });
      await parts[slug](page);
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
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < height; y += 500) {
      await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y);
      await page.waitForTimeout(120);
    }
    await eventually(async () => assert.equal(await page.locator("astro-island[ssr]").count(), 0));
    assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= width, "scrolls sideways");
    await page.waitForTimeout(1500);
    assert.deepEqual(errors, []);
    await close();
  }]);

jobs.push(["search words", () => {
  const { find, meant } = finder(catalog.map((p) => ({ slug: p.slug, type: p.type.toLowerCase(), ...wordsOf(p) })));
  const slugsFor = (q, type = "") => find(q, type).map((p) => p.slug);
  for (const [q, slug] of Object.entries({ slider: "prism-slider", SLIDERS: "prism-slider", "dark mode": "eclipse-toggle", datepicker: "highlighter-calendar", spinner: "chladni-loader", password: "fogged-secret", wizard: "chroma-stepper", quantity: "barrier-stepper", graph: "harp-chart", upload: "frost-progress", Notifications: "vellum-toasts" }))
    assert.ok(slugsFor(q).includes(slug), `"${q}" does not find ${slug}`);
  for (const p of catalog) assert.ok(slugsFor(p.name)[0] === p.slug && slugsFor(p.role).includes(p.slug), `${p.name} is not found by its name and role`);
  assert.equal(slugsFor("").length, catalog.length);
  assert.deepEqual(slugsFor("zzz"), []);
  assert.deepEqual(slugsFor("", "inputs"), catalog.filter((p) => p.type === "Inputs").map((p) => p.slug));
  assert.deepEqual(slugsFor("slider", "buttons"), []);
  for (const [q, word] of Object.entries({ swich: "switch", calender: "calendar", silder: "slider", siwtch: "switch", laoder: "loader", "progres bar": "", tosat: "toast", modal: "", tooltip: "", zzz: "", ab: "", slider: "" }))
    if (word || !find(q).length) assert.ok(meant(q) === word || (!word && find(meant(q)).length), `"${q}" suggests "${meant(q)}"`);
  for (const q of ["modal", "tooltip", "dropdown", "accordion"]) assert.equal(meant(q), "", `"${q}" is a real word for something else`);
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
  await p.fill("#finder [name=q]", "modal");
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
jobs.push(["finder", async () => {
  const { page: p, errors, close } = await open("/", { viewport: { width: 1440, height: 900 } });
  assert.equal((await shown(p)).length, slugs.length);
  await p.keyboard.press("/");
  await p.keyboard.type("dark mode");
  assert.deepEqual(await shown(p), ["eclipse-toggle"]);
  await p.click("#wipe");
  await eventually(async () => assert.equal((await shown(p)).length, slugs.length));
  assert.ok(await p.evaluate(() => document.activeElement.name === "q"), "clearing keeps you in the search");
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
  assert.match(await p.evaluate(() => navigator.clipboard.readText()), /^npx shadcn@latest add .*ferrofluid-button\.json$/);
  await p.check("[name=type][value='']");
  await p.fill("[name=q]", "");
  await p.locator("[name=q]").focus();
  await p.keyboard.type("zzz");
  assert.deepEqual(await shown(p), []);
  await p.click("text=Show all components");
  await eventually(async () => assert.equal((await shown(p)).length, slugs.length));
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
  await p.waitForURL("**/c/ferrofluid-button");
  await close();
}]);
jobs.push(["finder with 200 components", async () => {
  // The same page with the sheet repeated ten times, the way the build would write it.
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await context.newPage();
  await p.route(`${base}/`, async (route) => {
    const res = await route.fetch();
    let n = 0;
    const body = (await res.text()).replace(/(<div id="sheet"[^>]*>)([\s\S]*?)(<\/div>\s*<div id="more")/, (_, a, sheet, b) => a + sheet.repeat(10).replace(/<article class="tile"/g, (m) => (++n > PAGE ? `${m} hidden` : m)) + b);
    await route.fulfill({ response: res, body });
  });
  await p.goto(`${base}/`);
  const many = slugs.length * 10;
  assert.equal((await shown(p)).length, PAGE);
  await p.waitForTimeout(800);
  assert.ok((await p.locator(".tile[hidden] astro-island:not([ssr])").count()) === 0, "hidden tiles must not load");
  await p.click("#more button");
  assert.equal((await shown(p)).length, PAGE * 2);
  assert.match(await p.innerText("#more"), new RegExp(`${PAGE * 2} of ${many}`));
  // No holes: every row reaches both edges.
  const rows = await p.evaluate(() => Object.values(Object.groupBy([...document.querySelectorAll(".tile:not([hidden])")].map((t) => t.getBoundingClientRect()), (r) => Math.round(r.top))).map((r) => [Math.min(...r.map((b) => b.left)), Math.max(...r.map((b) => b.right))]));
  assert.ok(rows.every(([l, r]) => l < 2 && r > 1438), JSON.stringify(rows));
  await p.fill("#finder [name=q]", "slider");
  assert.ok(await p.isHidden("#more"));
  await context.close();
}]);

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
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let job; (job = jobs.shift()); )
    try { await job[1](); passed++; } catch (e) { failures.push(`${job[0]}: ${e.message.split("\n").slice(0, 6).join(" ")}`); }
}));
await browser.close();
await server.stop();
console.log(`${passed} of ${total} passed`);
if (failures.length) { console.log(failures.join("\n")); process.exit(1); }
