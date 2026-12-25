import { useState } from "react";
import { SpiritLevel } from "@/components/fidget/spirit-level";

export default function Demo() {
  const [hours, setHours] = useState(37);
  return (
    <div className="demo-col">
      <SpiritLevel label="Hours this week" value={hours} target={37} tolerance={1} span={10} format={(v) => `${v} h`} />
      <div className="demo-row">
        <button className="demo-btn" data-quiet onClick={() => setHours((h) => Math.max(0, h - 3))}>Take 3 off</button>
        <button className="demo-btn" onClick={() => setHours((h) => h + 3)}>Log 3 hours</button>
      </div>
    </div>
  );
}
