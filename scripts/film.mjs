// Drives a demo with a real mouse and saves a contact sheet, so motion can be reviewed as stills.
// usage: pnpm film [slug...]   (dev server must be running)
import { mkdirSync, rmSync } from "node:fs";
import { chrome, site } from "./help.mjs";
import { asked, drives, known } from "./parts.mjs";
known();
const base = await site();
const W = 560, H = 440;
const queue = asked.length ? [...asked] : Object.keys(drives);
const browser = await chrome();
// All of them at once would be too slow to show how they move.
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let slug; (slug = queue.shift()); ) {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
    page.setDefaultTimeout(4000);
    const wrong = (...said) => { console.log(slug, ...said); process.exitCode = 1; };
    page.on("pageerror", (e) => wrong("PAGEERROR", e.message.slice(0, 400)));
    page.on("console", (m) => ["error", "warning"].includes(m.type()) && !/ReadPixels/.test(m.text()) && wrong(m.type(), m.text().slice(0, 400)));
    await page.goto(`${base}/stage/${slug}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    const dir = `.shots/${slug}`;
    rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    const shots = [];
    const snap = async (ms = 0) => { if (ms) await page.waitForTimeout(ms); shots.push(await page.screenshot({ path: `${dir}/${String(shots.length).padStart(2, "0")}.png` })); };
    await snap();
    try { await drives[slug].scene?.(page, snap); } catch (e) { wrong("SCENE", e.message.slice(0, 300)); }
    while (shots.length % 3) await snap(120);
    await page.close();
    // Chrome lays out the sheet too, so there is no other program to install.
    const sheet = await browser.newPage({ viewport: { width: 1144, height: 300 }, deviceScaleFactor: 2 });
    await sheet.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(3,380px);gap:2px;background:#000}img{display:block;width:100%}</style>${shots.map((s) => `<img src="data:image/png;base64,${s.toString("base64")}">`).join("")}`);
    await sheet.screenshot({ path: `.shots/${slug}.png`, fullPage: true });
    await sheet.close();
    console.log(`wrote .shots/${slug}.png`);
  }
}));
await browser.close();
