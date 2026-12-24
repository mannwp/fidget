import { catalog, registryItem, site } from "@/data/source";

export const GET = () =>
  Response.json({
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: "fidget",
    homepage: site,
    items: catalog.map((p) => {
      const item = registryItem(p);
      return { ...item, files: item.files.map(({ content: _, ...f }) => f) };
    }),
  });
