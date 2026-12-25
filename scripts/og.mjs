// Renders a 1200x630 share image per component, mid-action, into public/og. Dev or preview server must be running.
// usage: node scripts/og.mjs [slug...]   With names, only those are drawn, so a branch that adds a part leaves the rest alone.
import { chromium } from "playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { catalog, drives } from "./parts.mjs";
const base = process.env.BASE ?? "http://localhost:4321";
mkdirSync("public/og", { recursive: true });
mkdirSync("public/thumb", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const only = process.argv.slice(2);
const queue = catalog.filter((p) => !only.length || only.includes(p.slug));
const total = queue.length;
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
    await drives[slug].pose?.(page);
    // The dev server reloads a page whose files have just changed, and the caption goes with it. Take that one again.
    if (!(await page.locator(".og").count())) {
      if (part.again) throw new Error(`${slug}: its pose loads the page again, which takes the caption away`);
      queue.unshift({ ...part, again: true });
      continue;
    }
    // A slow machine draws moving parts with less detail, and the last frame again in full. So stop the part here and wait for that.
    await page.evaluate(async () => {
      const last = new Promise((done) => requestAnimationFrame(done));
      window.requestAnimationFrame = () => 0;
      for (const a of document.getAnimations()) a.pause();
      await last;
      // The demo's own timers too, or its words run ahead of the picture.
      window.setTimeout = () => 0;
    });
    await page.waitForTimeout(700);
    await page.screenshot({ path: `public/og/${slug}.png` });
    // A close crop of the same moment, for lists and links.
    await page.addStyleTag({ content: ".og{display:none}[class^=demo]>:not([class^=fg-]){visibility:hidden}" });
    const clip = await page.evaluate(() => {
      // Everything the part draws, including sheets that hang outside its own box.
      const all = [...document.querySelectorAll("[class^=fg-],[class^=fg-] :is(div,canvas,button,a,span)")].filter((el) => !el.matches(".fg-press-lamp")).map((el) => el.getBoundingClientRect()).filter((r) => r.width > 4 && r.height > 4);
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
if (only.length) {
  await browser.close();
  console.log("wrote", total, "images");
  process.exit(total === only.length ? 0 : 1);
}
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
console.log("wrote", total + 1, "images");
