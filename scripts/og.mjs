// Renders a 1200x630 share image per component, mid-action, into public/og. Dev or preview server must be running.
import { chromium } from "playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { catalog } from "../src/data/catalog.ts";
const base = process.env.BASE ?? "http://localhost:4321";
mkdirSync("public/og", { recursive: true });
mkdirSync("public/thumb", { recursive: true });
const box = (p, sel) => p.locator(sel).first().boundingBox();
const act = {
  "ferrofluid-button": async (p) => { const b = await box(p, ".fg-ferro"); await p.mouse.move(b.x, b.y - 40); await p.mouse.move(b.x + b.width * 0.62, b.y - 12, { steps: 6 }); await p.waitForTimeout(900); },
  "lenticular-compare": async (p) => { await p.locator("input").fill("52"); await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(900); },
  "harp-chart": async (p) => { const b = await box(p, ".fg-harp"); await p.mouse.move(b.x + 40, b.y + 90); await p.mouse.move(b.x + b.width * 0.6, b.y + 90, { steps: 12 }); await p.waitForTimeout(60); },
  "mercury-switch": async (p) => { await p.click("[role=switch]"); await p.waitForTimeout(190); },
  "crystal-button": async (p) => { const b = await box(p, "button"); await p.mouse.move(b.x + b.width * 0.66, b.y + 20); await p.mouse.down(); await p.waitForTimeout(900); },
  "highlighter-calendar": async (p) => { await p.waitForTimeout(600); },
  "darkroom-image": async (p) => { await p.click("text=Print another"); await p.waitForTimeout(1900); },
  "raking-nav": async (p) => { await p.hover("text=Visit"); await p.waitForTimeout(700); },
  "eclipse-toggle": async (p) => { await p.click("[role=switch]"); await p.addStyleTag({ content: ".og{color:#fff}" }); await p.waitForTimeout(1700); },
  "chladni-loader": async (p) => { await p.waitForTimeout(1200); },
  "fogged-secret": async (p) => { const b = await box(p, ".fg-fog"); await p.mouse.move(b.x + 10, b.y + 34); await p.mouse.move(b.x + b.width * 0.55, b.y + 44, { steps: 12 }); await p.mouse.move(b.x + 40, b.y + 74, { steps: 12 }); await p.mouse.move(b.x + b.width * 0.62, b.y + 84, { steps: 12 }); },
  "focus-tabs": async (p) => { await p.click("[role=tab] >> nth=1"); await p.waitForTimeout(1200); },
  "barrier-stepper": async (p) => { await p.click("[aria-label^=More]"); await p.waitForTimeout(900); },
  "carbon-copy": async (p) => { await p.click("button"); await p.waitForTimeout(900); },
  "chroma-stepper": async (p) => { await p.click("text=Continue"); await p.waitForTimeout(1800); },
  "iron-filings": async (p) => { await p.click("text=Lifetime"); await p.waitForTimeout(130); },
  "vellum-toasts": async (p) => { await p.click("text=Send invoice"); await p.waitForTimeout(700); await p.click("text=Charge card"); await p.waitForTimeout(380); },
  "frost-progress": async (p) => { await p.waitForTimeout(3600); },
};
const browser = await chromium.launch({ channel: "chrome" });
const queue = [...catalog];
await Promise.all(Array.from({ length: 5 }, async () => {
  const page = await browser.newPage({ viewport: { width: 600, height: 315 }, deviceScaleFactor: 2, permissions: ["clipboard-write"] });
  page.setDefaultTimeout(4000);
  for (let part; (part = queue.shift()); ) {
    const { slug, name, role } = part;
    await page.goto(`${base}/stage/${slug}`, { waitUntil: "load" });
    await page.addStyleTag({ content: `body>astro-island{zoom:.66;padding-bottom:30px}.og{position:fixed;left:22px;bottom:15px;font:600 16px/1.2 "Special Gothic Variable"}.og+.og{left:auto;right:22px}` });
    await page.evaluate(([a, b]) => document.body.insertAdjacentHTML("beforeend", `<div class="og">${a}</div><div class="og">Fidget</div>`), [`${name} <span style="font-weight:430;opacity:.7">React ${role.toLowerCase()}</span>`]);
    await page.waitForFunction(() => !document.querySelector("astro-island[ssr]"));
    await page.waitForTimeout(250);
    await act[slug]?.(page);
    await page.screenshot({ path: `public/og/${slug}.png` });
    // A close crop of the same moment, for lists and links.
    await page.addStyleTag({ content: ".og{display:none}[class^=demo]>:not([class^=fg-]){visibility:hidden}" });
    const clip = await page.evaluate(() => {
      // Everything the part draws, including sheets that hang outside its own box.
      const part = document.querySelector("[class^=fg-]");
      const all = [part, ...part.querySelectorAll("div,canvas,button,a,span:not(.fg-press-lamp)")].map((el) => el.getBoundingClientRect()).filter((r) => r.width > 4 && r.height > 4);
      const [l, t, r, b] = [Math.min(...all.map((q) => q.left)), Math.min(...all.map((q) => q.top)), Math.max(...all.map((q) => q.right)), Math.max(...all.map((q) => q.bottom))];
      const w = Math.min(500, Math.max(118, (r - l) * 1.2, (b - t) * 1.2 * 1.6));
      const h = w / 1.6;
      return { x: Math.max(0, (l + r - w) / 2), y: Math.min(315 - h, Math.max(0, (t + b - h) / 2)), width: w, height: h };
    });
    const shot = await page.screenshot({ clip });
    const webp = await page.evaluate(async (src) => {
      const c = Object.assign(document.createElement("canvas"), { width: 448, height: 280 });
      const g = c.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.drawImage(await createImageBitmap(await (await fetch(src)).blob()), 0, 0, 448, 280);
      return c.toDataURL("image/webp", 0.86);
    }, `data:image/png;base64,${shot.toString("base64")}`);
    writeFileSync(`public/thumb/${slug}.webp`, Buffer.from(webp.split(",")[1], "base64"));
  }
}));
const home = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await home.goto(base, { waitUntil: "load" });
await home.addStyleTag({ content: ".top,.do,.say>div,.foot,.agents,.all{display:none!important}.say{grid-template-columns:1fr!important}.filings{height:400px!important}#parts{display:none!important}" });
await home.waitForTimeout(2700);
await home.screenshot({ path: "public/og/index.png" });
// Icons for places that do not take the svg.
const icon = async (size) => {
  await home.setViewportSize({ width: size, height: size });
  // Apple rounds the corners itself.
  await home.setContent(`<style>body{margin:0}svg{display:block;width:100vw}${size > 32 ? "rect{rx:0}" : ""}</style>${readFileSync("public/icon.svg", "utf8")}`);
  return home.screenshot({ omitBackground: true });
};
writeFileSync("public/apple-touch-icon.png", await icon(180));
const small = await icon(32);
// An .ico is a 22 byte header in front of the png.
const head = Buffer.from([0, 0, 1, 0, 1, 0, 32, 32, 0, 0, 1, 0, 32, 0, 0, 0, 0, 0, 22, 0, 0, 0]);
head.writeUInt32LE(small.length, 14);
writeFileSync("public/favicon.ico", Buffer.concat([head, small]));
await browser.close();
console.log("wrote", catalog.length + 1, "images");
