import { useState } from "react";
import { DarkroomImage } from "@/components/fidget/darkroom-image";

export default function Demo() {
  const [print, setPrint] = useState(0);
  return (
    <div className="demo-col" style={{ gap: 20 }}>
      <DarkroomImage key={print} src="/demo/cat-shades.webp" alt="A fluffy cat in round sunglasses" width={1000} height={800} style={{ maxWidth: 380 }} />
      <button className="demo-btn" onClick={() => setPrint(print + 1)}>Print another</button>
    </div>
  );
}
