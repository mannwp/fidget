import assert from "node:assert/strict";
import { attr, eventually } from "../../../scripts/help.mjs";

const file = { name: "lease.pdf", mimeType: "application/pdf", buffer: Buffer.from("x") };
const input = ".fg-tube input";
export const check = async (p) => {
  await p.keyboard.press("Tab");
  assert.ok(await p.evaluate(() => document.activeElement.matches("[type=file]")), "the real input takes focus");
  await p.setInputFiles(input, file);
  await eventually(async () => assert.equal(await p.textContent(".fg-tube [role=status]"), "Sending lease.pdf"));
  await eventually(async () => assert.ok(+(await attr(p, ".fg-tube [role=progressbar]", "aria-valuenow")) > 20));
  // Another file is turned away here, or the browser could open it in place of the page.
  assert.ok(await p.evaluate(() => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File(["x"], "b.pdf"));
    return !document.querySelector(".fg-tube").dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer }));
  }), "a file held over it while it sends");
  await eventually(async () => assert.equal(await p.textContent(".fg-tube [role=status]"), "Delivered: lease.pdf"));
  assert.equal(await p.locator(".fg-tube [role=progressbar]").count(), 0);
};

export const pose = async (p) => { await p.setInputFiles(input, file); await p.waitForTimeout(1350); };

export const scene = async (p, s) => {
  await p.setInputFiles(input, file); await s(100); await s(200); await s(300); await s(300); await s(500); await s(400); await s(1500);
};
