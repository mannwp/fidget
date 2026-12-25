# Adding a part

`<slug>` is the name in kebab-case. It is the folder, the file, the address and the install name, so choose it once.

1. **Choose the job, then the material.** Take an ordinary role that nothing in `src/parts/` fills well, and a material whose real behaviour shows that role's state. Done when one sentence says both: "a toggle whose thumb is a bead of mercury that pours to the other side".

2. **Write `src/components/fidget/<slug>.tsx`.** Export the component and an interface named `<Name>Props`, with a one-line `/** */` note above each prop. The docs, markdown and registry are read from that interface, so the build fails on a prop it cannot parse. Inputs take `value`, `defaultValue` and `onChange` through `useValue`, and follow a form reset with `useReset`. Done when it works by keyboard alone, with a parent that refuses the change, and with two of it on one page.

3. **Make `src/parts/<slug>/`:**

   | File | Holds |
   | --- | --- |
   | `part.ts` | Catalogue entry. `added` is the time you made it. The landing page shows the newest first, after the ones with a `place` at the top |
   | `demo.tsx` | The demo, which is also the printed example, so write it as a user would |
   | `drive.mjs` | `check` is required: what it does by keyboard. `pose` is the moment for the share image, `scene` the moves for `film.mjs` |
   | `look.ts` | Optional. What it does by itself the first time its tile is seen. Leave it out when that would submit, delete or play a sound |

   `src/parts/mercury-switch/` is the shortest complete example. Done when `pnpm check` is clean and the tile shows on the landing page.

4. **Film it and look.** With `pnpm dev` running, `pnpm film <slug>`, then open `.shots/<slug>.png`. Look at the first frame, the moment of change, both extremes and 390 px wide. A landing page tile can be as narrow as 340 px and has about 400 px of height for the demo, or 150 px with `small`. Done when each frame looks intended with nothing left to fix.

5. **Draw its pictures:** `pnpm og <slug>`, also with `pnpm dev` running. Without the name it redraws every part's, which would clash with other branches.

6. **Run `pnpm test`.** `pnpm test <slug>` is quicker while you work. Done when every check passes, including the ones that were there before.

## Removing or renaming

The component file, the folder, `public/og/<slug>.png` and `public/thumb/<slug>.webp` go together. People have installed from the old address, so prefer adding to renaming.
