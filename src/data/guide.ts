import { createHash } from "node:crypto";
import { types } from "./catalog";
import { licence } from "./details";
import { pages } from "./pages";
import { catalog, site } from "./source";

const list = types.map((t) => `### ${t}\n\n${catalog.filter((p) => p.type === t).map((p) => `- [${p.name}](${site}/c/${p.slug}.md): ${p.role}. ${p.line} Use for: ${p.use}`).join("\n")}`).join("\n\n");

const when = `Use Fidget when a React 19 screen needs one or two controls that people will remember: a switch, slider, date range picker, progress bar, loader, toast, tabs, stepper or button that should feel special. It suits landing pages, onboarding, settings with one important choice, and finished states.

Do not use it for whole forms, dense tables or long lists, for projects that are not React, or where the person asked for something plain. There is no select box or data table here.`;

const how = `1. Pick by role from the list, then read that component's markdown page. It has the props, an example, the keyboard behaviour and when to avoid it.
2. Install it with \`npx shadcn@latest add ${site}/r/<slug>.json\`. The files go into \`components/fidget\` and \`lib\`. The command needs a project with shadcn set up, which uses Tailwind. The components use neither, because styles ship inside them, so you can also copy the files by hand from the same address. Imports start with \`@/\`, which stands for the folder that holds \`components\` and \`lib\`.
3. Wire it to the state that is already there, and keep the existing labels. Everything under Inputs works controlled or uncontrolled.
4. Do not add your own reduced motion or off-screen handling. The components already do both.`;

/** llms.txt, and the front page as markdown. */
export const guide = `# Fidget

> ${catalog.length} animated React components. Each one is an ordinary UI part (a toggle, a slider, a date range picker) that behaves like a real material: mercury, ferrofluid, frost, ink in paper. One file each plus one or two small shared files, no dependencies, React 19 and TypeScript.

## When to use Fidget

${when}

## How to use it

${how}

## Components

${list}

## Machine readable

- [Registry index](${site}/r/registry.json): shadcn registry of every component
- [Everything in one file](${site}/llms-full.txt): all component pages joined together
- [Agent skill](${site}/.well-known/agent-skills/fidget/SKILL.md): this guide as an installable skill
- [Sitemap](${site}/sitemap.xml)

Every page has a markdown twin: add \`.md\` to its address, or ask for it with \`Accept: text/markdown\`.

## About

${pages.map((p) => `- [${p.title}](${site}/${p.slug}.md): ${p.description}`).join("\n")}
${licence.name ? `- Licence: ${licence.name}${licence.url && ` (${licence.url})`}\n` : ""}`;

export const skill = {
  name: "fidget",
  description: "Choose, install and wire up animated React components that behave like real materials (toggle, slider, date range picker, progress bar, loader, toasts, tabs, stepper, buttons). Use when a React screen needs one memorable control, or when someone mentions Fidget. Not for plain forms, tables, modals or projects without React.",
};
export const skillText = `---
name: ${skill.name}
description: ${skill.description}
---

# Fidget

${when}

## Steps

${how}

## Components

${list}
`;
export const skillDigest = `sha256:${createHash("sha256").update(skillText).digest("hex")}`;
