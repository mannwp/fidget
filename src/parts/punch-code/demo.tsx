import { useState } from "react";
import { PunchCode } from "@/components/fidget/punch-code";

export default function Demo() {
  const [error, setError] = useState("");
  return (
    <PunchCode
      label="Code from your phone. Try 408 169"
      error={error}
      onChange={() => setError("")}
      onComplete={(code) => setError(code === "408169" ? "" : "That is not the code. Check the last message.")}
    />
  );
}
