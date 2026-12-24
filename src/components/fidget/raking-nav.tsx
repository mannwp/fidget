"use client";
import { useRef } from "react";
import { clamp, spring, useLoop, type Spring } from "@/lib/fidget";

export interface RakingNavProps {
  /** Accessible name for the navigation. */
  label: string;
  /** Three to eight links. */
  items: { label: string; href: string }[];
  /** href of the page you are on. The lamp rests here. */
  current?: string;
  /** Called on click. Return nothing and the link behaves as usual. */
  onNavigate?: (href: string, event: React.MouseEvent) => void;
  className?: string;
}

const STEPS = 13;

/** Navigation set in raised letters. A lamp slides to whatever you point at, and every word throws its shadow away from it. */
export function RakingNav({ label, items, current, onNavigate, className }: RakingNavProps) {
  const root = useRef<HTMLElement>(null);
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const home = Math.max(0, items.findIndex((i) => i.href === current));
  const over = useRef<{ i: number; x: number } | null>(null);
  const y = useRef<Spring>({ x: NaN, v: 0 });
  const x = useRef<Spring>({ x: 0, v: 0 });

  const wake = useLoop(
    root,
    (dt) => {
      if (over.current && !links.current[over.current.i]) over.current = null;
      const el = links.current[over.current?.i ?? home];
      if (!el) return false;
      const ty = el.offsetTop + el.offsetHeight / 2;
      const tx = over.current?.x ?? el.offsetLeft - 18;
      if (Number.isNaN(y.current.x)) [y.current.x, x.current.x] = [ty, tx];
      const a = spring(y.current, ty, 95, 14.5, dt, 0.05);
      return spring(x.current, tx, 60, 13, dt, 0.05) || a;
    },
    () => {
      root.current?.style.setProperty("--x", `${x.current.x.toFixed(1)}px`);
      root.current?.style.setProperty("--y", `${y.current.x.toFixed(1)}px`);
      for (const el of links.current) {
        if (!el) continue;
        const dy = el.offsetTop + el.offsetHeight / 2 - y.current.x;
        const dx = el.offsetLeft + el.offsetWidth / 2 - x.current.x;
        const far = Math.abs(dy);
        // The lamp stands low, so shadows lengthen quickly with distance and then dissolve.
        const long = 5 + clamp(far, 0, 190) * 0.42;
        const len = Math.hypot(dx * 0.35, dy) || 1;
        const [ux, uy] = [(dx * 0.35) / len, dy / len];
        const near = clamp(1 - far / 210, 0, 1);
        const lit = clamp(1 - far / 46, 0, 1);
        const shadows = [`${(-ux * 0.8).toFixed(2)}px ${(-uy * 0.8).toFixed(2)}px .4px rgb(255 255 255/${(0.55 + near * 0.45).toFixed(2)})`];
        for (let k = 1; k <= STEPS; k++) {
          const t = k / STEPS;
          const d = long * t * t * (0.35 + 0.65 * (1 - lit * 0.75)) + t * 1.4;
          shadows.push(`${(ux * d).toFixed(2)}px ${(uy * d + lit * t * 3).toFixed(2)}px ${(0.5 + d * 0.16).toFixed(2)}px rgb(40 40 46/${(0.15 * (1 - t * 0.82) * (0.3 + near * 0.7) * (1 - lit * 0.55)).toFixed(3)})`);
        }
        el.style.textShadow = shadows.join();
        el.style.color = `rgb(29 30 34/${(0.66 + lit * 0.34).toFixed(3)})`;
      }
    },
  );

  const aim = (i: number, px?: number) => {
    const el = links.current[i]!;
    over.current = { i, x: px ?? el.offsetLeft + el.offsetWidth * 0.3 };
    wake();
  };
  const leave = () => {
    over.current = null;
    const i = links.current.findIndex((el) => el?.matches(":focus-visible"));
    if (i >= 0) aim(i);
    else wake();
  };
  return (
    <nav ref={root} aria-label={label} className={`fg-rake ${className ?? ""}`} onPointerLeave={leave}>
      <style href="fg-rake" precedence="fidget">{css}</style>
      <ul>
        {items.map((item, i) => (
          <li key={item.href}>
            <a
              ref={(el) => {
                links.current[i] = el;
              }}
              href={item.href}
              aria-current={item.href === current ? "page" : undefined}
              onClick={(e) => onNavigate?.(item.href, e)}
              onPointerMove={(e) => aim(i, e.clientX - root.current!.getBoundingClientRect().left)}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && aim(i)}
              onBlur={leave}
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const css = `
.fg-rake{position:relative;isolation:isolate;width:380px;max-width:100%;padding:26px 34px;border-radius:20px;overflow:hidden;background:#cfcecb;box-shadow:inset 0 0 0 1px #ffffff66,0 24px 50px -28px #2a2a2e8c}
.fg-rake::before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(150px 74px at var(--x,0) var(--y,50%),#fff,#fffffcd9 38%,#fff0 100%),radial-gradient(420px 260px at var(--x,0) var(--y,50%),#f4f2ede6,#f4f2ed00)}
.fg-rake::after{content:"";position:absolute;inset:0;z-index:-1;opacity:.5;mix-blend-mode:multiply;background:url("data:image/webp;base64,UklGRgQFAABXRUJQVlA4WAoAAAAgAAAAAwEAAwEASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZWUDggFgMAANAbAJ0BKgQBBAE+0WCqUqgqKKehEcnJQBoJaW7+gW1FeJ6GwgJNDvWo89XP/61DtwAWsTqTOFQX1kCiBRWxC+kHwUbRiw7TD90F+C+UGrI5DREJS5AcoZ7ixxg/c4wUY2lTy7l2imxovjPE+LhSFtLLqOQfCvDwPwzpvGUxWqk2RaLBfhEwoad6XlwhrkdSXk52Om+1isDtXXqnIrF8TL2sgEI/FjKMNs886V3tRl7X5nJl9ASFKhTiNrOfGfEkr9XPNxnn83e9WbZSdxOJ2V5zwEgOHO6Kvq9T7nENGlDn+cWKO0XAAAD+8OTRw2UUax5ulmpzrRKOj/3qrQHVx2omeYNkyu6SNVFOth0YTDPBaGEHj22L1okX6rL7jGtK8hbXN8sQcpcO/w263LDvVtMHBJ2d3Z7jKLCirKTjMMtIImb5flBEh/Ok/xEifxHWvl+kBpSWlmGOz2k3zob5VR5XamD+NlpcFs8MAJNNRnaKteh512xNH9rV3Mat8U9CgbK4+yBzWI6LFAeJrHxXeeE3b34fygtFNGvuROyqrUCIEIty1WQ/anZzkYHf9bNURxI79Fqgnn7QYFaJsAkwNdyrA7m9Cac5/g6aAH5Wmuj2c5X/Y8urEgE2oM246ewQPqv8a/ftQWP1B98yabLmASw1XtSajV/I/AbJvnlTIUht11ZYpPvJccOWOoxJM8SBGNzn7NUpRhbS223/XWqTUkgMHEyKFUERHbRtxogTrH1FveqaWLnp3Mm88Coav9ATDg2l5q54nPa563gTIz2jJQTLOvLf+w12b2CiJfCrHCNXjmrIOC8ntqD0GUPNcDRBdhJYbI/sQXbfRRUUMVmSthhvtk1kD+i4lGbu+MFMglh5YWljXZa4SRpYzTNkmF4NpjiIc+5Cogs7GB1ssWai4WiqYUCRSWE3dpC9+SFmH7TA1NHcG7lLC+0cimRywd797hvzomlO74No/2sGl4xBckbwUH0uhBMreH5MtG5vDDcsCikgvncE9Cr06odNLhvF9GA5CeSraWJRmAtFoR0nV0nMrr0AAAA=")}
.fg-rake ul{list-style:none;margin:0;padding:0}
.fg-rake a{display:inline-block;padding:7px 0;color:#1d1e22;font-size:34px;font-weight:560;letter-spacing:-.03em;line-height:1.15;text-decoration:none}
.fg-rake li{line-height:1;overflow-wrap:anywhere}
.fg-rake a:focus-visible{outline:2px solid #1d1e22;outline-offset:3px;border-radius:4px}
`;
