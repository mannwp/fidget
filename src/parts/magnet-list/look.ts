import { $, wait, type Look } from "@/site/moves";

// A pretend hand, because a dispatched pointer cannot be captured. The grip is worked by its keys.
export default (async (t, live) => {
  const grip = $(t, "li:nth-child(4) button");
  const press = (key: string) => grip.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  grip.click();
  for (let i = 0; i < 2 && live(); i++) {
    await wait(420);
    press("ArrowUp");
  }
  await wait(600);
  if (grip.getAttribute("aria-pressed") === "true") grip.click();
}) satisfies Look;
