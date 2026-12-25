import type { Part } from "../data/catalog";

/** Tiles shown before "Show more", and how many each press adds. A few more when the last row has room for them. */
export const PAGE = 24;

/** What a search looks through: names first, everything else second. Spelling is only corrected to words from the first two. */
export const wordsOf = (p: Part) => ({ name: `${p.name} ${p.role} ${p.type}`, also: p.also, about: `${p.line} ${p.seo} ${p.use}` });

const plain = (s: string) => ` ${s.toLowerCase().replace(/[^a-z0-9]+/g, " ")}`;

const split = (q: string) => plain(q).split(" ").filter(Boolean);

const letters = (w: string) => [...w].sort().join("");

/** How many letters to add, drop or change to get from one word to the other. */
function apart(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) row = row.reduce<number[]>((next, up, j) => [...next, j ? Math.min(up + 1, next[j - 1] + 1, row[j - 1] + +(a[i - 1] !== b[j - 1])) : i], []);
  return row[b.length];
}

/** Search over anything with a type and words. */
export function finder<T extends { type: string; name: string; also: string; about: string }>(all: T[]) {
  const index = all.map((it) => ({ it, name: plain(it.name), rest: plain(`${it.also} ${it.about}`) }));
  const known = [...new Set(all.flatMap((it) => split(`${it.name} ${it.also}`)))].filter((w) => w.length > 3);

  /** An empty search or type matches everything. Matches in names hide the rest. */
  const find = (q: string, type = "") => {
    // Words match from their start, and a plural finds the singular.
    const words = split(q).map((w) => ` ${w.length > 3 ? w.replace(/s$/, "") : w}`);
    const pool = index.filter((p) => !type || p.it.type === type);
    const named = pool.filter((p) => words.every((w) => p.name.includes(w)));
    return (named.length ? named : pool.filter((p) => words.every((w) => (p.name + p.rest).includes(w)))).map((p) => p.it);
  };

  /** The search they probably meant, or "" when nothing is close. */
  const meant = (q: string) => {
    const fixed = split(q).map((w) => {
      if (find(w).length) return w;
      // Swapped letters count as one mistake.
      const same = letters(w);
      const near = known.map((k) => [letters(k) === same ? 1 : apart(w, k), k] as const).sort((a, b) => a[0] - b[0])[0];
      return w.length > 3 && near[0] <= (w.length > 6 ? 2 : 1) ? near[1] : "";
    });
    const said = fixed.join(" ");
    return fixed.every(Boolean) && said !== split(q).join(" ") && find(said).length ? said : "";
  };
  return { find, meant };
}
