import { HarpChart } from "@/components/fidget/harp-chart";

const visits = [
  { label: "Jan", value: 3120 },
  { label: "Feb", value: 4480 },
  { label: "Mar", value: 3960 },
  { label: "Apr", value: 6240 },
  { label: "May", value: 8815 },
  { label: "Jun", value: 7350 },
  { label: "Jul", value: 5410 },
  { label: "Aug", value: 9670 },
];

export default function Demo() {
  return <HarpChart label="Visits by month" data={visits} sound />;
}
