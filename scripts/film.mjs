// Drives a demo with a real mouse and saves a contact sheet, so motion can be reviewed as stills.
// usage: node scripts/film.mjs <slug...>   (dev server must be running)
import { chromium } from "playwright";
import { mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { drives } from "./parts.mjs";
const base = process.env.BASE ?? "http://localhost:4321";
const W = 560, H = 440;
const slugs = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(drives);
const browser = await chromium.launch({ channel: "chrome" });
await Promise.all(slugs.map(async (slug) => {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  page.setDefaultTimeout(4000);
  page.on("pageerror", (e) => console.log(slug, "PAGEERROR", e.message.slice(0, 400)));
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && console.log(slug, m.type(), m.text().slice(0, 400)));
  await page.goto(`${base}/stage/${slug}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  const dir = `.shots/${slug}`;
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  let i = 0;
  const snap = async (ms = 0) => { if (ms) await page.waitForTimeout(ms); await page.screenshot({ path: `${dir}/${String(i++).padStart(2, "0")}.png` }); };
  await snap();
  try { await drives[slug].scene?.(page, snap); } catch (e) { console.log(slug, "SCENE", e.message.slice(0, 300)); }
  while (i % 3) await snap(120);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `${dir}/%02d.png`, "-vf", `scale=760:-1,tile=3x${i / 3}:padding=4`, "-frames:v", "1", `.shots/${slug}.png`]);
  await page.close();
}));
await browser.close();
console.log("done", slugs.join(" "));
