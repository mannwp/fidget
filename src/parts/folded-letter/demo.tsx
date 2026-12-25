import { useState } from "react";
import { FoldedLetter } from "@/components/fidget/folded-letter";

export default function Demo() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <button className="demo-btn" onClick={() => setOpen(true)}>Cancel booking</button>
      <FoldedLetter open={open} onClose={close} title="Give up your room?">
        <p style={{ margin: "0 0 14px" }}>You have the corner room from 14 to 17 March, with breakfast.</p>
        <p style={{ margin: "0 0 26px" }}>We will offer it to the next person on the list today. Your deposit goes back to your card within five days.</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <button className="demo-btn" onClick={close}>Keep my room</button>
          <button className="demo-btn" data-quiet onClick={close}>Give it up</button>
        </div>
      </FoldedLetter>
    </>
  );
}
