"use client";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { calm, clamp, spring, useLoop, useValue, type Spring } from "@/lib/fidget";

export interface MagnetItem {
  id: string;
  label: string;
  /** Small text beside the grip. */
  detail?: string;
}

export interface MagnetListProps {
  /** Accessible name for the list. */
  label: string;
  /** Controlled items, in order. */
  value?: MagnetItem[];
  /** Starting items when uncontrolled. */
  defaultValue?: MagnetItem[];
  /** Called with the items in their new order, once a strip is put down. */
  onChange?: (items: MagnetItem[]) => void;
  className?: string;
}

const GAP = 11;
const NONE: MagnetItem[] = [];

/** A list you put in order by hand. The strips are magnets with like poles, so neighbours get out of the way before you touch them. */
export function MagnetList({ label, value, defaultValue = NONE, onChange, className }: MagnetListProps) {
  const [now, set] = useValue(value, defaultValue, onChange);
  const list = useRef<HTMLUListElement>(null);
  const strips = useRef(new Map<string, HTMLLIElement>());
  const moves = useRef(new Map<string, { y: Spring; lift: Spring }>());
  // The strip in the air. `top` is where the pointer wants it, and stays empty when it is moved by keys.
  const hold = useRef<{ id: string; order: string[]; top?: number; grab: number; pointer?: number } | null>(null);
  const [held, setHeld] = useState("");
  const [said, setSaid] = useState("");
  // A drag gives the grip the focus, so Escape works. It needs no ring for that.
  const [byHand, setByHand] = useState(false);
  const ids = now.map((it) => it.id);
  const nameOf = (id: string) => now.find((it) => it.id === id)?.label ?? "";

  const tall = (id: string) => strips.current.get(id)?.offsetHeight ?? 0;
  const topsOf = (order: string[]) => {
    let y = 0;
    return new Map(order.map((id) => [id, (y += tall(id) + GAP) - tall(id) - GAP]));
  };

  const place = () => {
    for (const [id, m] of moves.current) {
      const el = strips.current.get(id);
      if (!el) {
        moves.current.delete(id);
        continue;
      }
      const [by, lift] = [m.y.x - el.offsetTop, m.lift.x];
      el.style.transform = Math.abs(by) < 0.05 && !lift ? "" : `translateY(${by.toFixed(2)}px) scale(${(1 + lift * 0.02).toFixed(4)})`;
      el.style.zIndex = lift > 0.02 ? "2" : "";
      el.style.setProperty("--fg-mag-lift", lift.toFixed(3));
    }
  };
  const wake = useLoop(
    list,
    (dt) => {
      const h = hold.current;
      const still = calm();
      let order = h?.order ?? ids;
      let slots = topsOf(order);
      const air = h && moves.current.get(h.id);
      if (h && air && h.top !== undefined) {
        // It trades places when it is most of the way to the next strip.
        for (;;) {
          const i = order.indexOf(h.id);
          const mid = h.top + tall(h.id) / 2;
          const near = (k: number) => {
            const reach = (tall(h.id) + tall(order[k])) / 2 + GAP;
            return (slots.get(order[k])! + tall(order[k]) / 2 - mid) * (k - i) < reach * 0.45;
          };
          const to = i + 1 < order.length && near(i + 1) ? i + 1 : i > 0 && near(i - 1) ? i - 1 : i;
          if (to === i) break;
          order = h.order = order.with(i, order[to]).with(to, h.id);
          slots = topsOf(order);
        }
      }
      const at = h ? order.indexOf(h.id) : -1;
      let back = 0;
      let moving = false;
      order.forEach((id, i) => {
        const slot = slots.get(id)!;
        let m = moves.current.get(id);
        if (!m) moves.current.set(id, (m = { y: { x: slot, v: 0 }, lift: { x: 0, v: 0 } }));
        if (i === at) return;
        let push = 0;
        if (h && air && !still) {
          // The two next to it feel it most, and push the ones behind them in turn.
          const [side, away] = [Math.sign(i - at), Math.abs(i - at)];
          const next = order[at + side];
          const reach = (tall(h.id) + tall(next)) / 2 + GAP;
          const gap = (slots.get(next)! + tall(next) / 2 - air.y.x - tall(h.id) / 2) * side;
          push = side * clamp(reach - gap, 0, reach) * 0.8 * 0.75 ** (away - 1);
          if (away === 1) back -= push;
        }
        moving = spring(m.y, slot + push, 420, 27, dt, 0.03) || moving;
        moving = spring(m.lift, 0, 520, 32, dt) || moving;
      });
      if (h && air) {
        // Pushing a magnet at another one, you feel it push back.
        moving = spring(air.y, h.top === undefined ? slots.get(h.id)! : h.top + back * 0.25, h.top === undefined ? 300 : 1100, h.top === undefined ? 27 : 58, dt, 0.03) || moving;
        moving = spring(air.lift, 1, 380, 28, dt) || moving;
      }
      return moving;
    },
    place,
  );
  // A new order moves the elements at once, so put them back where they looked before anything is painted.
  useLayoutEffect(place);
  useEffect(() => {
    const h = hold.current;
    // The list changed under a strip that was in the air.
    if (h && (h.order.length !== ids.length || h.order.some((id) => !ids.includes(id)))) {
      hold.current = null;
      setHeld("");
    }
  });

  const take = (id: string, order = ids) => {
    hold.current = { id, order, grab: 0 };
    setHeld(id);
  };
  const drop = (keep: boolean) => {
    const h = hold.current;
    if (!h) return;
    hold.current = null;
    setHeld("");
    const to = keep ? h.order : ids;
    setSaid(`${nameOf(h.id)} ${keep ? "dropped at" : "is back at"} position ${to.indexOf(h.id) + 1} of ${ids.length}`);
    if (to.some((id, i) => id !== ids[i])) set(to.map((id) => now.find((it) => it.id === id)!));
    wake();
  };

  /** Where the pointer is, in the list's own pixels. */
  const yOf = (e: PointerEvent) => {
    const b = list.current!.getBoundingClientRect();
    return ((e.clientY - b.top) * list.current!.offsetHeight) / b.height;
  };
  const down = (id: string) => (e: PointerEvent<HTMLLIElement>) => {
    const grip = e.currentTarget.querySelector("button")!;
    // A finger on the strip itself scrolls the page. Only the grip drags.
    if (e.button || hold.current?.pointer !== undefined || (e.pointerType !== "mouse" && !grip.contains(e.target as Node))) return;
    // A strip still held by the keyboard is put down first, and this render has yet to hear of its new order.
    const order = hold.current?.order;
    drop(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    grip.focus({ preventScroll: true });
    setByHand(true);
    take(id, order);
    const top = moves.current.get(id)?.y.x ?? e.currentTarget.offsetTop;
    Object.assign(hold.current!, { pointer: e.pointerId, top, grab: yOf(e) - top });
    wake();
  };
  const move = (e: PointerEvent) => {
    const h = hold.current;
    if (!h || h.pointer !== e.pointerId) return;
    h.top = clamp(yOf(e) - h.grab, -GAP * 2, list.current!.offsetHeight - tall(h.id) + GAP * 2);
    wake();
  };
  const up = (e: PointerEvent) => hold.current?.pointer === e.pointerId && drop(true);

  const keys = (e: KeyboardEvent) => {
    setByHand(false);
    const h = hold.current;
    if (!h) return;
    if (e.key === "Escape") {
      e.preventDefault();
      return drop(false);
    }
    const i = h.order.indexOf(h.id);
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: ids.length - 1 }[e.key];
    if (to === undefined || h.pointer !== undefined) return;
    e.preventDefault();
    if (to === i || !(to in h.order)) return;
    const rest = h.order.filter((id) => id !== h.id);
    h.order = [...rest.slice(0, to), h.id, ...rest.slice(to)];
    setSaid(`${nameOf(h.id)}, position ${to + 1} of ${ids.length}`);
    wake();
  };

  return (
    <div className={`fg-mag ${className ?? ""}`} data-hand={byHand || undefined}>
      <style href="fg-mag" precedence="fidget">{css}</style>
      <ul ref={list} role="list" aria-label={label}>
        {now.map((it) => (
          <li
            key={it.id}
            ref={(el) => {
              if (el) strips.current.set(it.id, el);
              else strips.current.delete(it.id);
            }}
            data-held={it.id === held || undefined}
            onMouseDown={(e) => e.preventDefault()}
            onPointerDown={down(it.id)}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
          >
            <span>{it.label}</span>
            {it.detail && <small>{it.detail}</small>}
            <button
              type="button"
              aria-label={`Move ${it.label}`}
              aria-pressed={it.id === held}
              onKeyDown={keys}
              onBlur={() => {
                setByHand(false);
                if (hold.current?.pointer === undefined) drop(true);
              }}
              // Only from the keyboard or a screen reader. A mouse has already dragged.
              onClick={(e) => {
                if (e.detail) return;
                if (hold.current) return drop(true);
                take(it.id);
                setSaid(`${it.label} picked up at position ${ids.indexOf(it.id) + 1} of ${ids.length}. Arrow keys move it, Space drops it, Escape puts it back.`);
                wake();
              }}
            >
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <path d="M2 5h12M2 8h12M2 11h12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </button>
          </li>
        ))}
      </ul>
      <span role="status" className="fg-mag-said">{said}</span>
    </div>
  );
}

const css = `
.fg-mag{position:relative;isolation:isolate;width:340px;max-width:100%;color:#17181b}
.fg-mag ul{position:relative;display:grid;gap:${GAP}px;margin:0;padding:0;list-style:none}
/* Printed vinyl on a sheet of rubber magnet, whose dark edge shows below. */
.fg-mag li{position:relative;display:flex;align-items:center;gap:12px;min-height:48px;padding:0;padding-inline-start:16px;border-radius:3px;background:#fff;box-shadow:0 0 0 1px #17181b1a,0 4px 0 #2b2c30;font-size:16px;line-height:1.3;cursor:grab;user-select:none;-webkit-user-select:none}
.fg-mag li::before{content:"";position:absolute;inset:3px 1px -4px;z-index:-1;border-radius:inherit;box-shadow:0 18px 22px -2px #0000007a;opacity:var(--fg-mag-lift,0);pointer-events:none}
.fg-mag li[data-held]{cursor:grabbing}
.fg-mag span{flex:1;min-width:0;padding:8px 0;overflow-wrap:anywhere}
.fg-mag small{font-size:14px;opacity:.68}
.fg-mag button{appearance:none;align-self:stretch;display:grid;place-items:center;flex:none;width:48px;padding:0;border:0;border-radius:5px;background:none;color:inherit;cursor:inherit;touch-action:none;-webkit-tap-highlight-color:transparent}
.fg-mag svg{opacity:.5}
.fg-mag button:focus-visible{outline:2px solid #17181b;outline-offset:-5px}
.fg-mag button[aria-pressed=true]:focus-visible{outline-width:3px}
.fg-mag[data-hand] button{outline:none!important}
.fg-mag-said{position:absolute;width:1px;height:1px;padding:0!important;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media (hover:hover){.fg-mag li:hover svg{opacity:.85}}
@media (forced-colors:active){.fg-mag li[data-held]{outline:2px solid}}
`;
