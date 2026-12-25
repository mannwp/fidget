import assert from "node:assert/strict";
import { attr, eventually } from "../../../scripts/help.mjs";

export const check = async (p) => {
  const says = (word) => eventually(async () => assert.equal(await p.textContent("output"), word));
  const input = p.locator("input");
  for (const [password, word] of [["password1234", "Weak"], ["aaaaaaaaaaaaaaaaaaaa", "Weak"], ["harbour7km", "Fair"], ["", ""], ["tin boat on a long lake", "Strong"]]) {
    await input.fill(password);
    await says(word);
  }
  await p.locator("button").press("Enter");
  assert.equal(await attr(p, "input", "type"), "text");
  assert.equal(await attr(p, "button", "aria-label"), "Hide password", "its name holds the word on it");
  assert.equal(await p.inputValue("input"), "tin boat on a long lake");
};

export const pose = async (p) => { await p.click("button"); await p.fill("input", "tin boat, long lake"); await p.waitForTimeout(1800); };

export const scene = async (p, s) => {
  await p.click("button");
  await p.click("input");
  await p.keyboard.type("tin"); await s(60); await s(700);
  await p.keyboard.type(" boat o"); await s(120); await s(900);
  await p.keyboard.type("n a l"); await s(120); await s(900);
  await p.keyboard.type("ong lake"); await s(120); await s(150); await s(1200);
  await p.fill("input", ""); await s(200); await s(1200);
};
