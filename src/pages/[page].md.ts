import { pageMarkdown, pages } from "@/data/pages";
import { site } from "@/data/source";
import { guide } from "@/data/guide";

const lost = `# There is no page here\n\nThe address may have changed, or it was never one. Try one of these instead:\n\n- [Every component, by role](${site}/llms.txt)\n- [All component pages in one file](${site}/llms-full.txt)\n- [Sitemap](${site}/sitemap.xml)\n- [Home](${site}/)\n`;

// What agents get when they ask for the front page, a plain page or a missing one as markdown. See middleware.ts.
export const getStaticPaths = () => [
  { params: { page: "index" }, props: { text: guide } },
  { params: { page: "404" }, props: { text: lost } },
  ...pages.map((p) => ({ params: { page: p.slug }, props: { text: pageMarkdown(p) } })),
];
export const GET = ({ props }: { props: { text: string } }) => new Response(props.text, { headers: { "content-type": "text/markdown; charset=utf-8" } });
