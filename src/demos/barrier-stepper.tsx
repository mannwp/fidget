import { BarrierStepper } from "@/components/fidget/barrier-stepper";

export default function Demo() {
  return <BarrierStepper label="Guests" defaultValue={4} min={1} max={24} />;
}
