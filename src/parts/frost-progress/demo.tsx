import { useEffect, useState } from "react";
import { FrostProgress } from "@/components/fidget/frost-progress";

export default function Demo() {
  const [value, setValue] = useState(34);
  useEffect(() => {
    const t = setTimeout(() => setValue((v) => (v >= 100 ? 0 : Math.min(100, v + 7 + Math.random() * 11))), value >= 100 ? 3600 : 1100);
    return () => clearTimeout(t);
  }, [value]);
  return <FrostProgress label={value >= 100 ? "Backup complete" : "Backing up photos"} value={value} />;
}
