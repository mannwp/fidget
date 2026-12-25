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

// Every blurred shadow is a blur of its own in every frame, for every word. Six do, when each is blurred as far as the gap to the one before.
const STEPS = 6;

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
        const shadows = [`${(-ux * 0.8).toFixed(2)}px ${(-uy * 0.8).toFixed(2)}px 0 rgb(255 255 255/${(0.55 + near * 0.45).toFixed(2)})`];
        let was = 0;
        for (let k = 1; k <= STEPS; k++) {
          const t = k / STEPS;
          const d = long * t * t * (0.35 + 0.65 * (1 - lit * 0.75)) + t * 1.4;
          shadows.push(`${(ux * d).toFixed(2)}px ${(uy * d + lit * t * 3).toFixed(2)}px ${d < 1.6 ? 0 : Math.max(1, d - was).toFixed(1)}px rgb(40 40 46/${(0.3 * (1 - t * 0.82) * (0.3 + near * 0.7) * (1 - lit * 0.55)).toFixed(3)})`);
          was = d;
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
.fg-rake::after{content:"";position:absolute;inset:0;z-index:-1;background:url("data:image/webp;base64,UklGRtwKAABXRUJQVlA4TNAKAAAvgUAgEEcAEIT/bw8RZ/hPLGG0bZt2g/n/5IyNR/R/AmD04Niva/CdbQ8sSZIkvRACXAHJ+ww5mhQsLCTZyUIsBGTqkSAgBZC8T8FNiJhVURARCtu2bcTufvIfG1vVFX6yApz9uF3r+/6ff/qX519uOAL31wZHZJ01/7n+rep6/6/7C/IZuO5zJeRxYbouszekDB+YnCaxGzeIyB/f+a/3n3VjFubncdOND6f7SzIbzj2ucz56wwWCVFGY1USGkUHWkUFyc8iw2BXfwUi3n5vDB+asld9F9j2RXdwfb0/u52t+Rh5VxvmADOQ3600eEQyIa4ReNxeX2USta2ZVWQ7Q8cXeNfsIV/TPnzQJvfdeMBn31/38yvuf05wqA0Q+mex2CwdxWQ2GjGBHgiOkrZIViCRTPrVpbpeMOfTXOC4Cyw1GssjnZuyM6M3aAlIDUgZW5IHpzQgGBSLriWuTJQYQfksB477zoCKSlc+VeX9VsH2AfOt+XDKgvmV4Y3fgUGGpgM16NpfnfWaB1H/AdH+L+ytjFsn8NY8iA+Yr7sv9Rcsau5gl9K3qgAyGDCisKlfGbCLD7wkWTK95AEb+63NUoO+P8+ED42A6Qz53o/7ed+WX+ojUj01wvsiQxrDLucjIUTlskAOzsmL6S2SsaUa6UFkb019mwFRRZEW/NquCAoJJ5EyLXm9E6aYBc39xquiZ9lsiVv59pSBN+yiSjLISPX5fQrpdg1t86JYleYitb+e+fq9dbFDl4gMDVWTcd4OYsb+9zFcAsmIWH55lMJlmb7OQ8evnWW9WMIAC02vmWtcUTPfKoLdA0NtttqiK/qrIBHz3M8fgZhP55B+3s5eMFGYaj1WlmM2nCwSx0L2IuDDdvbfLzS4VuJVlTokSkMANPkwiza43DZQIWFHResucD/QWFhncZKwsgCEUkEDGol9YMiqSOb/iFosMvQPM/fUg/hRvW4F0Lu6vaeR36GD+mbwyKrDE2y6r/IJE1H2RRzHefMXMYHt8dF9Ag7tQDhbmgeUGUlsDZAEuZ3efxhb4o8wKyIrIICA6wmNBhq9QXFxvs8wfnZP1HeinnSaY4bk+MHqz+qsW8BV5sRgeSTC9nr0K7JL1+TAZ4xcMJlGQzxdsng88/EJewTSRYRYyYLwRoIKFzbINss78zllGqpo+JZXOl/4zgLZgRkcvZTPAQUxnyKrIWKsIOxogq+ztShaMDMD0SQbh/wGqnqdwPkKhAPTKMksC82BWBQGmZWRFQsz6IGBWClAGWCQKIA+zk0hA5hOGvb/U2jykwrlzvmRkAKaXykhgFr1R5rFePhoZAEijYRGoGrswfWYiksCEMIDldhHALDLIOryRBhm4Y++7mcwkNefDwxH89RFrF4E8HxXT3eeLWNxxTWBT1ZJEQxS7EAjjbpKC2dwqdjMFMEDELgDz4hrA6j1tVh0XZ1cJZ6srgmfPnB4NyXfAZdp8kQcZO63xDEZvtJVFosk1MCBeMtJsezPzhDpAG5p/6oyoEGmg9QKzdQQWGbKs2bYR/1g/upkfSVaFBN3rN9xfTEbuQjpC7yJLIatmRYCPc74QgYH5w/3I2qyK6e6lKil4dB7OF+cGwPnwHXV4I++n17/HyElMyyowcyJrx68VyAKPm4qYDfKoGIoq4bG4A5f1m3JaAPNoEUXSPkhVwQsU87FgFJ4Ls0h5YbvlnC+IKlZkyPy+WmQD+dyMS+R2ZwGTKQwZFhILsQTdGRDMgtuKWXqhMw4wvQHTCyoAI5t+AaQF41xQ4c1xwew039c0LGRpHbcrmK4AxuJgfaD7JZD13Dbg/IkZGWSs7oh5IdNlcXmc3QWDXrLI2l4JSdrvDFnBygD224J8e36AAPfzbycVZDGbGQSwYei/4gJTVYWF4yL5Dv16bAZTMUtkzOYgUjasD3pkzSTCFjC9iQwVG2YXGTIC+bSZAapnBXmFDFlRYcAsutc0049sz94gmwq4xSwkvdCRrJ25v8C0Nz3k89EJWFsZzGmhAjpjswruu7JQwHxNFeQsEHkN5yt7+hHA2aZVRNZPn63Uh+l8mT8F8/grBHrtlDeygCy3iiQjRQZgZOV3idkFGXH/cQMLE5yP2ZjbRQb6vhuN6c1CqQJkpMcyGmSwdeUID6LuMnoVWFnQTDNZkcdlyApmUSuVDNqbgXPlE88WI2edL+GNDF4+yMgyy2Zsmm6wjqs3Zu/7FVkVyFi/K24BZBjI0ul3FDFw/eXYDEvWEfqFCr8thowM5m//vTyk2QrT3WToty1j9te1yJVFYDFUkBkDGQtUhf+PwpyAOd9q+Ttn6kMZs0xn5Cy4kQGhme02HRkfkoHjaUGuDFT0kkF9B8maZaiVCrDELIhBPmdrlgyzKKVwEc9dGiNlGOCoCg2g1fT/zdbGrNn2Qff95+fhjZ3XdNtZuge3oJAzGbhdaMjgJi4gSxiOi1lvJh6vEID7zit/oJf25na7/rzAV7UPonHcSGE4KraGkszaLYNBBTFNIKsqIKEAu1H3zTTTYPaaYWmbRCbrs62YFRQWjAtpOC5ksGaFOSKDAbMZGex4rGxyu1m7REasN9UDBpHITMzs9PTsmC+9Yroi2F4kjg9j2fRVpUqjyKwju+k10KQ24xdMSxk96lu0c5kGYPohVFVJTKvAHDSikgsVqEICGVURMsyThnqeS2Zx9kr3c9ObLGC8kUxvpDSPqajCygJLXG2rUJaooCHiH/cWPTJ8IGb8nmlekfrx0zpBzOxjX5BMg3004mPF0oysmAdw/jiOMIPAN7u5rF0WGVmxeYRB5v2xlIzdFSgwUgZ2YO6mF1VghLDUQNLoXdLlhlRZBYt4JINMEQBmU5X7K3gu7k0mhmKyuJ/MKatwFeWXvgohvIlZINxUwJwvvkNTxE7vghlx/yPM40VW18L9AWInyDkw5BFImNVAW0XGaTMCJWMBs1sifQMCggQw/T/n5v/6YKrMz1sJAS9QX96YE1L3nYyt0AFSMIEHiM2Cr6AHVEXNKlnRbZt6Luj5ClWgZ1V4zCO/Y0VWzLLAylEh7dnrjfRrPQ94Qo43e2cWWRXy04y4vz6U0W0a9umVFahIIMtWqPILRwYiFym8kT3oTUb3LJCEX3C9/7wkHcaWWYgAQmRAmhWz/HLJKLLCCooBBQRABhNeQ5b50KwE1ZVf08sLpDakYu/d3UhAGaZRjQ0Idb10nz8+WPIIY7t7kRkZuiqWF4xGVqQM0qyPNiOSWUAjwRBwGEB50y8Vsx4MKcLj7dvMzkIhmEWHz+4dMBZklgGqMDuQ+XBjyjVsgQBWZFYV2Inpbb9w9k97zgs3VRU9fb6mgVkm4ILZrXnbjzqqZFhvLpRKM8zKWpCZcMA/PiQIUwNYNQPOR+gXAGa6IKMsMavqihQZZXaKNMYtMshYYDqk7HUF3F80JGjadAZsWkfIWgCSSBUwq3xQMpheyO/w96UpzIJBXR3UgkHQrFFxiJ8HIOOFWWCYnW6AOR+g4ghw/1mqinOhVKwPNBl4ZTDK+qgyWZlR0ftH+LWxdsmYnP55TFbPA38BiHwQ1Zt5BY34cHcSkcc1wyzzHfXxrKfv05vxOFc+F/w8ku7zwfQiUHt/4UaYBhKmEY2rCxaR16h6e3y98iaOKE4gD93pGyWtsBMZ3qiMPI6QmLnLpyTMKqgIzQXoxSyZyIAgg+HnBWYD441sCQ==") 0 0/260px}
.fg-rake ul{list-style:none;margin:0;padding:0}
.fg-rake a{display:inline-block;padding:7px 0;color:#1d1e22;font-size:34px;font-weight:560;letter-spacing:-.03em;line-height:1.15;text-decoration:none}
.fg-rake li{line-height:1;overflow-wrap:anywhere}
.fg-rake a:focus-visible{outline:2px solid #1d1e22;outline-offset:3px;border-radius:4px}
`;
