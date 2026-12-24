import type { Part } from "@/data/catalog";
import { catalog, markdownOf } from "@/data/source";

export const getStaticPaths = () => catalog.map((p) => ({ params: { slug: p.slug }, props: p }));
export const GET = ({ props }: { props: Part }) =>
  new Response(markdownOf(props), { headers: { "content-type": "text/markdown; charset=utf-8" } });
