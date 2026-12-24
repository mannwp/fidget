import { useState } from "react";
import { ChromaStepper } from "@/components/fidget/chroma-stepper";

const steps = ["Address", "Delivery", "Payment", "Review"];

export default function Demo() {
  const [step, setStep] = useState(1);
  return (
    <div className="demo-col">
      <ChromaStepper label="Checkout" steps={steps} current={step} onChange={setStep} />
      <div className="demo-row">
        <button className="demo-btn" data-quiet disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
        <button className="demo-btn" onClick={() => setStep(step === steps.length ? 0 : step + 1)}>
          {step === steps.length ? "Start again" : step === steps.length - 1 ? "Place order" : "Continue"}
        </button>
      </div>
    </div>
  );
}
