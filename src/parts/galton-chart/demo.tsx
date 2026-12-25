import { GaltonChart } from "@/components/fidget/galton-chart";

const minutes = [
  { label: "10", value: 38 },
  { label: "15", value: 142 },
  { label: "20", value: 391 },
  { label: "25", value: 604 },
  { label: "30", value: 548 },
  { label: "35", value: 327 },
  { label: "40", value: 169 },
  { label: "45", value: 84 },
  { label: "50", value: 31 },
];

export default function Demo() {
  return <GaltonChart label="Deliveries by minutes taken" data={minutes} />;
}
