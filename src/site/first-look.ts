import { calm } from "@/lib/fidget";

// Each tile shows its trick once, the first time it is properly in view and nobody has touched it.
const $ = <T extends HTMLElement>(t: Element, q: string) => t.querySelector<T>(q)!;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const say = (t: Element, text: string) => {
  const el = [...t.querySelectorAll<HTMLElement>("button,label")].find((b) => b.textContent!.trim().startsWith(text));
  // Clicking a label would move focus as well, and draw a ring nobody asked for.
  // Throws when a demo has been reworded, which the tests notice.
  (el instanceof HTMLLabelElement ? el.control : el)!.click();
};
/** Sets a native input the way React listens for. */
function put(el: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}
/** Runs a pretend pointer along a path across `el`. `at` returns fractions of its size. */
async function trace(el: Element, live: () => boolean, ms: number, at: (t: number) => [number, number], down = false) {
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
const slide = async (el: HTMLInputElement, live: () => boolean, stops: number[]) => {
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

const tricks: Record<string, (t: Element, live: () => boolean) => unknown> = {
  "ferrofluid-button": (t, live) => trace($(t, ".fg-ferro"), live, 3000, (u) => [0.5 - 0.62 * Math.cos(u * 5), 0.5 - 1.0 * Math.sin(u * 5)]),
  "lenticular-compare": (t, live) => slide($(t, "input"), live, [92, 40]),
  "harp-chart": (t, live) => trace($(t, ".fg-harp"), live, 1700, (u) => [0.04 + 0.86 * u, 0.5]),
  "mercury-switch": (t) => $(t, "[role=switch]").click(),
  "prism-slider": (t, live) => slide($(t, "input"), live, [74, 24]),
  "raking-nav": async (t, live) => {
    const links = [...t.querySelectorAll("a")];
    for (const i of [2, 3, 0]) if (live()) await trace(links[i], live, 750, () => [0.4, 0.5]);
  },
  "eclipse-toggle": (t) => $(t, "[role=switch]").click(),
  "fogged-secret": async (t, live) => {
    $(t, "button").click();
    await wait(3200);
    if (live()) $(t, "button").click();
  },
  "focus-tabs": async (t, live) => {
    const tabs = t.querySelectorAll<HTMLElement>("[role=tab]");
    tabs[2].click();
    await wait(1700);
    if (live()) tabs[1].click();
  },
  "barrier-stepper": async (t, live) => {
    for (let i = 0; i < 3 && live(); i++) {
      $(t, "[aria-label^=More]").click();
      await wait(900);
    }
  },
  "chroma-stepper": async (t, live) => {
    say(t, "Continue");
    await wait(2200);
    if (live()) say(t, "Continue");
  },
  "iron-filings": (t) => say(t, "Lifetime"),
  "vellum-toasts": async (t, live) => {
    say(t, "Send");
    await wait(1100);
    if (live()) say(t, "Invite");
  },
  "letterpress-field": async (t, live) => {
    const box = $<HTMLInputElement>(t, "input");
    put(box, "");
    for (const c of "Ines & Theo") {
      if (!live()) return;
      put(box, box.value + c);
      await wait(120);
    }
  },
};

if (!calm()) {
  const io = new IntersectionObserver(
    (seen) => {
      seen
        .filter((e) => e.isIntersecting)
        .forEach(async ({ target: tile }, i) => {
          io.unobserve(tile);
          const trick = tricks[(tile as HTMLElement).dataset.slug!];
          let live = true;
          const stop = (e: Event) => e.isTrusted && (live = false);
          for (const type of ["pointerenter", "touchstart", "focusin"]) tile.addEventListener(type, stop, { passive: true });
          for (let n = 0; n < 40 && tile.querySelector("astro-island[ssr]"); n++) await wait(100);
          await wait(450 + i * 650);
          if (!live || !trick) return;
          // Nobody asked for this, so screen readers should not hear about it.
          const loud = [...tile.querySelectorAll("[role=status],[aria-live],output")].map((el) => [el, el.getAttribute("aria-live")] as const);
          loud.forEach(([el]) => el.setAttribute("aria-live", "off"));
          setTimeout(() => loud.forEach(([el, was]) => (was ? el.setAttribute("aria-live", was) : el.removeAttribute("aria-live"))), 8000);
          trick(tile, () => live);
        });
    },
    { threshold: 0.7 },
  );
  document.querySelectorAll(".tile").forEach((t) => io.observe(t));
}
