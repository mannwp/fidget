import { StressRange } from "@/components/fidget/stress-range";

export default function Demo() {
  return <StressRange label="Price per night" min={40} max={400} step={5} defaultValue={[95, 260]} format={(v) => `€${v}`} />;
}
