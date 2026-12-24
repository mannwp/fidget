import { useState } from "react";
import { RakingNav } from "@/components/fidget/raking-nav";

const items = ["Exhibitions", "Collection", "Visit", "Bookshop"].map((label) => ({ label, href: `#${label.toLowerCase()}` }));

export default function Demo() {
  const [page, setPage] = useState("#collection");
  return (
    <RakingNav
      label="Museum"
      items={items}
      current={page}
      onNavigate={(href, e) => {
        e.preventDefault();
        setPage(href);
      }}
    />
  );
}
