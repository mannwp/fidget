import { useState } from "react";
import { EclipseToggle } from "@/components/fidget/eclipse-toggle";

export default function Demo() {
  const [dark, setDark] = useState(false);
  return (
    <div className="demo-sky" data-dark={dark || undefined}>
      <EclipseToggle dark={dark} onChange={setDark} size={132} />
    </div>
  );
}
