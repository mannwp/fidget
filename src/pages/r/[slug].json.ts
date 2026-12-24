import type { Part } from "@/data/catalog";
import { catalog, registryItem } from "@/data/source";

export const getStaticPaths = () => catalog.map((p) => ({ params: { slug: p.slug }, props: p }));
export const GET = ({ props }: { props: Part }) =>
  Response.json({ $schema: "https://ui.shadcn.com/schema/registry-item.json", ...registryItem(props) });
