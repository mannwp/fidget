import { inOrder, type Entry } from "./part";

export { types, type Part } from "./part";

const found = import.meta.glob<Entry>("../parts/*/part.ts", { import: "default", eager: true });
/** Every folder in src/parts, in landing page order. Scripts get the same list from scripts/parts.mjs. */
export const catalog = inOrder(Object.entries(found).map(([path, entry]) => ({ slug: path.split("/").at(-2)!, ...entry })));
