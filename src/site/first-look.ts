import { calm } from "@/lib/fidget";
import { wait, type Look } from "./moves";

// Each tile shows its trick once, the first time it is properly in view and nobody has touched it.
const looks = import.meta.glob<Look>("../parts/*/look.ts", { import: "default" });

if (!calm()) {
  const io = new IntersectionObserver(
    (seen) => {
      seen
        .filter((e) => e.isIntersecting)
        .forEach(async ({ target: tile }, i) => {
          io.unobserve(tile);
          let live = true;
          const stop = (e: Event) => e.isTrusted && (live = false);
          for (const type of ["pointerenter", "touchstart", "focusin"]) tile.addEventListener(type, stop, { passive: true });
          for (let n = 0; n < 40 && tile.querySelector("astro-island[ssr]"); n++) await wait(100);
          const trick = await looks[`../parts/${(tile as HTMLElement).dataset.slug}/look.ts`]?.();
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
