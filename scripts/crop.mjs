// Viewport-sized shots down a page. usage: node scripts/crop.mjs <width> <path> <out-prefix>
import { chromium } from "playwright";
const [w, path, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: +w, height: +w < 700 ? 844 : 1120 } });
await p.goto((process.env.BASE ?? "http://localhost:4321") + path, { waitUntil: "load" });
await p.waitForTimeout(900);
const h = await p.evaluate(() => document.documentElement.scrollHeight), vh = p.viewportSize().height;
for (let y = 0, i = 0; y < h; y += vh, i++) { await p.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), y); await p.waitForTimeout(500); await p.screenshot({ path: `.shots/${out}-${String(i).padStart(2, "0")}.png` }); }
await b.close();
