import { lazy, Suspense, type ComponentType } from "react";

const loaders = import.meta.glob<{ default: ComponentType }>("../parts/*/demo.tsx");
/** Stands in for a demo that could not be fetched, or the stage would stay empty without a word. */
const Lost = () => <p>The demo did not load. Reload the page to try again.</p>;
const demos = Object.fromEntries(
  Object.entries(loaders).map(([path, load]) => [path.split("/").at(-2)!, lazy(() => load().catch((e) => {
    if (import.meta.env.SSR) throw e; // A build has to stop here.
    console.error(e);
    return { default: Lost };
  }))]),
);

/** Renders one demo by slug, as its own lazily loaded chunk. */
export default function Stage({ slug }: { slug: string }) {
  const Demo = demos[slug];
  return (
    <Suspense>
      <Demo />
    </Suspense>
  );
}
