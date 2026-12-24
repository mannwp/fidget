// Runs on the host, in front of the static files. An agent that asks for markdown gets a page's markdown twin at the
// same address, and a markdown 404 where there is no page. Browsers are let through untouched.
// Vercel picks this file up by its name. It only uses web standards, so other hosts can call it the same way.
export const config = { matcher: ["/((?!_astro/|.*\\.).*)"] };

/** True when markdown is asked for by name and wanted at least as much as HTML. */
export function wantsMarkdown(accept: string | null) {
  const wish = Object.fromEntries((accept ?? "").toLowerCase().split(",").map((part) => {
    const [type, ...rest] = part.split(";").map((s) => s.trim());
    const q = Number(rest.find((r) => r.startsWith("q="))?.slice(2) ?? 1);
    return [type, Number.isNaN(q) ? 0 : q];
  }));
  return wish["text/markdown"] > 0 && wish["text/markdown"] >= (wish["text/html"] ?? 0);
}

export default async function middleware(request: Request) {
  if (!["GET", "HEAD"].includes(request.method) || !wantsMarkdown(request.headers.get("accept"))) return;
  const { origin, pathname } = new URL(request.url);
  const page = pathname.replace(/\/$/, "") || "/index";
  let found = await fetch(`${origin}${page}.md`);
  // Only a missing page is a 404. For any other trouble the host answers as it normally would.
  if (!found.ok && found.status !== 404) return;
  const status = found.status;
  if (!found.ok) found = await fetch(`${origin}/404.md`);
  return new Response(request.method === "HEAD" ? null : await found.text(), {
    status,
    headers: { "content-type": "text/markdown; charset=utf-8", vary: "Accept", "cache-control": "public, max-age=0, must-revalidate" },
  });
}
