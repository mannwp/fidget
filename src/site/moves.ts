// Small moves for the look.ts of a part: what it does by itself the first time its tile is seen.
/** `t` is the tile. `live` turns false as soon as the visitor takes over. */
export type Look = (t: Element, live: () => boolean) => unknown;

export const $ = <T extends HTMLElement>(t: Element, q: string) => t.querySelector<T>(q)!;
export const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const say = (t: Element, text: string) => {
  const el = [...t.querySelectorAll<HTMLElement>("button,label")].find((b) => b.textContent!.trim().startsWith(text));
  // Clicking a label would move focus as well, and draw a ring nobody asked for.
  // Throws when a demo has been reworded, which the tests notice.
  (el instanceof HTMLLabelElement ? el.control : el)!.click();
};
/** Sets a native input the way React listens for. */
export function put(el: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}
/** Runs a pretend pointer along a path across `el`. `at` returns fractions of its size. */
export async function trace(el: Element, live: () => boolean, ms: number, at: (t: number) => [number, number], down = false) {
  const send = (type: string, t: number) => {
    const b = el.getBoundingClientRect();
    const [x, y] = at(t);
    el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: "mouse", pointerId: 1, buttons: down ? 1 : 0, clientX: b.left + b.width * x, clientY: b.top + b.height * y }));
  };
  const start = performance.now();
  for (let t = 0; t < 1 && live() && el.checkVisibility(); ) {
    t = Math.min(1, (performance.now() - start) / ms);
    send("pointermove", t);
    await new Promise(requestAnimationFrame);
  }
  if (live() && el.checkVisibility()) for (const type of ["pointerout", "pointerleave"]) send(type, 1);
}
export const slide = async (el: HTMLInputElement, live: () => boolean, stops: number[]) => {
  for (const to of stops) {
    const from = +el.value;
    for (let i = 1; i <= 40 && live(); i++) {
      const u = i / 40;
      put(el, String(Math.round(from + (to - from) * u * u * (3 - 2 * u))));
      await wait(18);
    }
    await wait(450);
  }
};
