import { useState } from "react";
import { MembraneMenu } from "@/components/fidget/membrane-menu";

export default function Demo() {
  const [did, setDid] = useState("");
  return (
    <div style={{ display: "grid", justifyItems: "start", gap: 12, marginBottom: 210 }}>
      <MembraneMenu
        items={[
          { label: "Rename", hint: "F2", onSelect: () => setDid("Rename") },
          { label: "Duplicate", onSelect: () => setDid("Duplicate") },
          { label: "Move to", onSelect: () => setDid("Move to") },
          { label: "Archive", onSelect: () => setDid("Archive") },
        ]}
      >
        Drawing 14
      </MembraneMenu>
      <span role="status" style={{ minHeight: "1.5em" }}>{did && `You picked ${did}`}</span>
    </div>
  );
}
