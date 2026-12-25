# Fidget

React components that behave like real materials, and the site that documents them. People copy single files out of here into their own projects, so every component is written for a stranger's codebase first and this site second.

## Rules

- **Copyable.** Files in `src/components/fidget/` and `src/lib/` import React and `@/lib/fidget` or `@/lib/fidget-gl`, nothing else. Styles live in the component's own `css` string, and every class in it starts with that component's `fg-` name.
- **Native underneath.** Start from the real control (`<input type="range">`, `<button>`) or the standard ARIA pattern. The drawing sits on top, `aria-hidden`, and the part still works if it never appears.
- **Asleep by default.** A part draws only while something moves. Idle, off screen or under reduced motion it costs nothing, and reduced motion lands on the final state at once.
- **One folder per part.** Everything about a part except its component file is in `src/parts/<slug>/`. The site, tests and scripts find the folders themselves, so adding a part touches no shared file and two people can add parts at the same time.
- **Quiet.** Motion comes from the material and explains the state. When a detail could be louder or calmer, make it calmer.
- **True.** Site copy states only what the code does. Facts nobody has supplied stay empty in `src/data/details.ts`, and empty ones stay off the site.
- **Plain words.** Copy, comments and docs use short everyday sentences. A comment gives the reason, not a description of the line.

## Checking your work

`pnpm check` for types, then `pnpm test`: a production build and every behaviour check in the installed Chrome, about a minute. `pnpm test <part of a name>...` builds and runs only those checks. `node scripts/test.mjs <part of a name>...` skips the build, which is enough after changing only a `drive.mjs`.

Run `pnpm og` and `pnpm test` one after the other. Together they load the machine enough to make a timing check fail.

A part that only passes its tests is half checked. Look at it: `pnpm film <slug>` plays it with a real mouse and saves a contact sheet to `.shots/<slug>.png` (dev server running; set `BASE` if it is not on port 4321).

## Read first

- `CONTRIBUTING.md`, "Commit messages", before writing a commit or a pull request title. We use Conventional Commits.
- `docs/new-component.md` when adding, renaming or removing a part.
- `docs/drawing.md` when changing anything that uses canvas, a shader, `useLoop` or the pointer.
