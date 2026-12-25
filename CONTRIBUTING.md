# Contributing

Bug fixes, new components and better words are all welcome.

You need Node 22.18 or newer, pnpm and Google Chrome.

```bash
pnpm install
pnpm dev      # http://localhost:4321
pnpm check    # types
pnpm test     # production build, then every behaviour check in Chrome: about a minute, or two with four cores
```

`pnpm test mercury-switch` builds and runs only the checks with that in their name, and takes several names. A failed run ends with the command that repeats what failed. If something you did not touch fails, run that first: a few checks watch the clock, and a busy machine can trip them.

The build says that `SITE_URL` and a few details are missing. That is fine here.

## Fixing something

Add a check that fails without your fix. Checks for one component go in `src/parts/<slug>/drive.mjs`, checks for the site in `scripts/test.mjs`. If it moves, `pnpm film <slug>` saves a sheet of pictures to `.shots/<slug>.png` while `pnpm dev` runs.

## Adding a component

Follow [docs/new-component.md](docs/new-component.md). Everything goes into new files, so your branch will not clash with someone else's new component.

Before you spend a weekend on it, open an issue with one sentence: which ordinary control it replaces, and which material it behaves like. A component fits when the material makes the state of the control easier to see, and when nothing in `src/parts/` already does that job well.

## Commit messages

We follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/):

```
type(scope): what the commit does
```

| Type | For |
| --- | --- |
| `feat` | A new component, prop or site feature |
| `fix` | Something that was broken |
| `perf` | The same result with less work |
| `refactor` | Code that moves or changes shape, with the same behaviour |
| `docs` | Words only |
| `test` | Checks only |
| `build`, `ci`, `chore` | Packages, the GitHub workflow, everything else |

- **Scope** is the component's folder name, or `site`, `lib` or `scripts`. Leave it out when a commit touches everything.
- **Subject** is an order in lower case with no full stop, up to 72 characters: "add", not "added".
- **Body**, after an empty line, says why, when the subject does not make it obvious.
- **Breaking changes** get a `!` before the colon and a `BREAKING CHANGE:` line at the end that says what to change. Renaming or removing a prop, a component or its address is breaking, because people have already copied the old one.

```
feat(wax-seal): add a checkbox closed with sealing wax
fix(crystal-button): ignore the right mouse button
feat(prism-slider)!: rename tint to color

BREAKING CHANGE: pass color where you passed tint.
```

Commits made before this rule keep their old messages.

## Sending it

Keep a pull request to one thing, and include a short screen recording if anything moves. By contributing you agree that your work is published under the [MIT licence](LICENSE). Only send code, pictures and fonts you have the right to share.

If you work with an AI agent, it will find its instructions in [AGENTS.md](AGENTS.md).
