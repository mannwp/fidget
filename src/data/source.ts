import { gzipSync } from "node:zlib";
import type { Part } from "./catalog";
import { catalog } from "./catalog";
import { licence } from "./details";

const files = import.meta.glob<string>("../components/fidget/*.tsx", { query: "?raw", import: "default", eager: true });
const demos = import.meta.glob<string>("../parts/*/demo.tsx", { query: "?raw", import: "default", eager: true });
const libs = import.meta.glob<string>("../lib/*.ts", { query: "?raw", import: "default", eager: true });

export const codeOf = (slug: string) => files[`../components/fidget/${slug}.tsx`];
/** The component and the shared files it imports, by the path they are installed at. */
export const filesOf = (slug: string) => [
  { path: `components/fidget/${slug}.tsx`, content: codeOf(slug) },
  ...["fidget", "fidget-gl"].filter((n) => codeOf(slug).includes(`"@/lib/${n}"`)).map((n) => ({ path: `lib/${n}.ts`, content: libs[`../lib/${n}.ts`] })),
];
export const demoOf = (slug: string) => demos[`../parts/${slug}/demo.tsx`].replaceAll(/ (className="demo-[^"]*"|data-quiet)/g, "");
const kB = (text: string) => (gzipSync(text).length / 1024).toFixed(1);
export const sizeOf = (slug: string) => kB(codeOf(slug));
export const sharedSize = (lib: "fidget" | "fidget-gl") => kB(libs[`../lib/${lib}.ts`]);
/** The shared files one part needs, together. */
export const sharedOf = (slug: string) => kB(filesOf(slug).slice(1).map((f) => f.content).join(""));
export const exportName = (p: Part) => p.name.replaceAll(" ", "");

export const site = (import.meta.env.SITE ?? "http://localhost:4321").replace(/\/$/, "");
export const addCommand = (slug: string) => `npx shadcn@latest add ${site}/r/${slug}.json`;

export interface Prop {
  name: string;
  type: string;
  required: boolean;
  text: string;
}

/** Reads props straight out of the component's exported interface, so the docs cannot drift. */
export function propsOf(p: Part): Prop[] {
  const code = codeOf(p.slug);
  const body = code.match(new RegExp(`export interface ${exportName(p)}Props[^{]*\\{\\n([\\s\\S]*?)\\n\\}`))?.[1];
  if (!body) throw new Error(`No props interface in ${p.slug}`);
  const out: Prop[] = [];
  let doc = "";
  for (const line of body.split("\n")) {
    const note = line.match(/^\s*\/\*\* (.*) \*\/$/);
    const prop = line.match(/^ {2}(\w+)(\?)?: (.*);$/);
    if (note) doc = note[1];
    else if (prop) {
      out.push({ name: prop[1], type: prop[3], required: !prop[2], text: doc || FALLBACK[prop[1]] || "" });
      doc = "";
    } else if (line.trim()) throw new Error(`Cannot read prop in ${p.slug}: ${line}`);
  }
  return out;
}
const FALLBACK: Record<string, string> = {
  className: "Added to the outermost element.",
  disabled: "Turns it off.",
  children: "The label.",
  items: "The rows.",
};

/** The native element whose attributes a part passes on, such as "button". */
export function nativeOf(p: Part) {
  const from = codeOf(p.slug).match(new RegExp(`export interface ${exportName(p)}Props extends ([^{]+)`))?.[1];
  const tag = from?.match(/(\w+)HTMLAttributes</)?.[1].toLowerCase();
  if (from && !tag) throw new Error(`Cannot read what ${p.slug} extends: ${from}`);
  return tag;
}

/** Everything else a part exports: the shape of an option, or a function to call. Fails the build on an export it cannot read. */
export function typesOf(p: Part) {
  const code = codeOf(p.slug);
  const known = [`${exportName(p)}Props`, exportName(p)];
  const found = [...code.matchAll(/^(?:\/\*\* .* \*\/\n)?export (?:interface (\w+)[\s\S]*?^\}|type (\w+)[\s\S]*?;(?=\n(?![ }]))|function (\w+)[\s\S]*?\)(?= \{\n))/gm)];
  if (found.length !== code.match(/^export /gm)!.length) throw new Error(`Cannot read every export of ${p.slug}`);
  return found.filter((m) => !known.includes(m[1] ?? m[2] ?? m[3])).map((m) => m[0]).join("\n\n");
}

export function markdownOf(p: Part) {
  const rows = propsOf(p).map((r) => `| \`${r.name}\`${r.required ? " (required)" : ""} | \`${r.type.replaceAll("|", "\\|")}\` | ${r.text} |`);
  const types = typesOf(p);
  const native = nativeOf(p);
  return `# ${p.name}

> ${p.role} for React. ${p.line}

- Page: ${site}/c/${p.slug}
- Source: ${site}/r/${p.slug}.json
- Needs: React 19. No other packages.
- Keyboard: ${p.keys}.
- Reduced motion: supported. State changes land without the animation.
${licence.name ? `- Licence: ${licence.name}${licence.url && ` (${licence.url})`}\n` : ""}
## When to use it

${p.use}

Avoid it for: ${p.avoid}

## Install

\`\`\`bash
${addCommand(p.slug)}
\`\`\`

This adds ${filesOf(p.slug).map((f) => `\`${f.path}\``).join(", ")}. The command needs a project with shadcn set up, which uses Tailwind. The component uses neither, so you can also copy the same files by hand from the source JSON above. Imports start with \`@/\`, which stands for the folder that holds \`components\` and \`lib\`.

## Example

\`\`\`tsx
${demoOf(p.slug).trim()}
\`\`\`

## Props

| Prop | Type | Notes |
| --- | --- | --- |
${rows.join("\n")}
${native ? `\nIt also takes any other \`<${native}>\` attribute.\n` : ""}${types ? `\n\`\`\`ts\n${types}\n\`\`\`\n` : ""}`;
}

export const registryItem = (p: Part) => ({
  name: p.slug,
  type: "registry:component",
  title: p.name,
  description: `${p.role}. ${p.line} Use for: ${p.use}`,
  categories: [p.type.toLowerCase(), p.role.toLowerCase()],
  dependencies: [] as string[],
  files: filesOf(p.slug).map(({ path, content }) => ({ path, type: path.startsWith("lib") ? "registry:lib" : "registry:component", target: path, content })),
  docs: `${site}/c/${p.slug}.md`,
});

/** Key names in a sentence, set as little keys. */
export const keycaps = (text: string) => text.replace(/\b(Page Up|Page Down|Home|End|Enter|Space|Tab|Arrow keys)\b/g, "<kbd>$1</kbd>");

export const promptFor = (p: Part) =>
  `Read ${site}/c/${p.slug}.md, install ${p.name} with the shadcn command there, and use it for the ${p.role.toLowerCase()} in this screen. Keep my existing state and labels.`;

export { catalog };
