import { NeedleFilter } from "@/components/fidget/needle-filter";

const walks = [
  { id: "mill", label: "Mill pond loop", detail: "3 km", tags: ["Flat", "Dogs", "Pub"] },
  { id: "ridge", label: "Ridge path", detail: "11 km", tags: ["Dogs", "Views"] },
  { id: "canal", label: "Canal to the lock", detail: "6 km", tags: ["Flat", "Dogs"] },
  { id: "tower", label: "Old signal tower", detail: "8 km", tags: ["Views", "Pub"] },
  { id: "dunes", label: "Dunes at low tide", detail: "5 km", tags: ["Flat", "Views"] },
];

export default function Demo() {
  return <NeedleFilter label="Walks" filters={["Flat", "Dogs", "Views", "Pub"]} items={walks} />;
}
