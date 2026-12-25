import assert from "node:assert/strict";
import { eventually } from "../../../scripts/help.mjs";

const left = (p) => p.evaluate(() => [...document.querySelectorAll(".fg-needle li:not([inert])")].map((li) => li.querySelector(".fg-needle-text > *").textContent.split(" ")[0]).join(" "));
const says = (p, words) => eventually(async () => assert.equal(await p.textContent(".fg-needle [role=status]"), words));

export const check = async (p) => {
  await says(p, "All 4");
  await p.getByLabel("Dogs").press("Space");
  await says(p, "3 of 4");
  assert.equal(await left(p), "Mill Ridge Canal");
  await p.emulateMedia({ forcedColors: "active" });
  await eventually(async () => assert.equal(await p.evaluate(() => new Set([...document.querySelectorAll(".fg-needle input")].map((el) => getComputedStyle(el).backgroundColor)).size), 2, "a filter that is on looks different in high contrast"));
  await p.emulateMedia({ forcedColors: null });
  // A second needle takes more away. A card has to be notched for both.
  await p.getByLabel("Flat").press("Space");
  await says(p, "2 of 4");
  assert.equal(await left(p), "Mill Canal");
  // What is left can be read: each card is clear of the one after it.
  await p.waitForTimeout(900);
  const [a, b] = await p.evaluate(() => [...document.querySelectorAll(".fg-needle li:not([inert])")].map((li) => li.getBoundingClientRect().top));
  assert.ok(b - a > 45, "cards stay apart");
  await p.getByLabel("Views").press("Space");
  await says(p, "0 of 4");
  for (const f of ["Views", "Flat", "Dogs"]) await p.getByLabel(f).press("Space");
  await says(p, "All 4");
  assert.equal(await left(p), "Mill Ridge Canal Old");
  // On a right-to-left page the count is at the other end, not on top of the name.
  await p.evaluate(() => (document.documentElement.dir = "rtl"));
  const [name, count] = await p.evaluate(() => ["legend", "[role=status]"].map((q) => { const r = document.createRange(); r.selectNodeContents(document.querySelector(`.fg-needle ${q}`)); return r.getBoundingClientRect(); }).map((r) => [r.left, r.right]));
  assert.ok(count[1] < name[0], `the count at ${count} covers the name at ${name}`);
};

export const pose = async (p) => { await p.click("text=Dogs"); await p.mouse.move(5, 5); await p.waitForTimeout(1100); };

export const scene = async (p, s) => {
  await p.click("label:has-text('Dogs')"); await s(40); await s(40); await s(60); await s(80); await s(80); await s(700);
  await p.click("label:has-text('Flat')"); await s(120); await s(900);
  await p.click("label:has-text('Views')"); await s(900);
  await p.click("label:has-text('Dogs')"); await s(60); await s(800);
};
