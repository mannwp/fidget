import { MagnetList } from "@/components/fidget/magnet-list";

const jobs = [
  { id: "sand", label: "Sand the frame", detail: "2 h" },
  { id: "prime", label: "Prime", detail: "40 min" },
  { id: "paint", label: "First coat", detail: "1 h" },
  { id: "wheels", label: "True the wheels", detail: "30 min" },
  { id: "tape", label: "New bar tape", detail: "20 min" },
];

export default function Demo() {
  return <MagnetList label="Bike jobs, in order" defaultValue={jobs} />;
}
