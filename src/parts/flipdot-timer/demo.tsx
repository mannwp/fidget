import { useState } from "react";
import { FlipdotTimer } from "@/components/fidget/flipdot-timer";

export default function Demo() {
  const [sent, setSent] = useState(1);
  const [done, setDone] = useState(false);
  return (
    <div className="demo-col">
      <FlipdotTimer key={sent} label="Time until you can ask for a new code" seconds={15} onDone={() => setDone(true)} doneText="You can ask for a new code" />
      <button className="demo-btn" disabled={!done} onClick={() => { setSent(sent + 1); setDone(false); }}>Send a new code</button>
    </div>
  );
}
