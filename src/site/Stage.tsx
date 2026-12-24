import { lazy, Suspense, type ComponentType } from "react";

const loaders = import.meta.glob<{ default: ComponentType }>("../parts/*/demo.tsx");
const demos = Object.fromEntries(
  Object.entries(loaders).map(([path, load]) => [path.split("/").at(-2)!, lazy(load)]),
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
