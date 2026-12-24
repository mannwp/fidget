import { useRef } from "react";
import { BlownFuse } from "@/components/fidget/blown-fuse";

export default function Demo() {
  const tries = useRef(0);
  // Fails the first time and works the second.
  const load = () => new Promise<void>((ok, fail) => setTimeout(() => (tries.current++ ? ok() : fail()), 1600));
  return (
    <BlownFuse title="Your messages did not load" onRetry={load}>
      Nothing is lost. Check your connection, then try again.
    </BlownFuse>
  );
}
