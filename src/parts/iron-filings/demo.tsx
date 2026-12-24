import { IronFilings } from "@/components/fidget/iron-filings";

const plans = [
  { value: "month", label: "Monthly" },
  { value: "year", label: "Yearly" },
  { value: "life", label: "Lifetime" },
];

export default function Demo() {
  return <IronFilings label="Billing" options={plans} defaultValue="year" />;
}
