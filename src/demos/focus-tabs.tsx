import { FocusTabs } from "@/components/fidget/focus-tabs";

const tabs = [
  { id: "near", label: "Portraits", content: "Shot at f/1.4 with the eyes sharp and everything behind them gone. Two hours, one location, forty finished frames." },
  { id: "mid", label: "Interiors", content: "Natural light only, from the first hour of the day to the last. We bring the ladder, you hide the cables." },
  { id: "far", label: "Landscapes", content: "Available as prints up to two metres wide, on cotton paper, signed and numbered on the back." },
];

export default function Demo() {
  return <FocusTabs label="Services" tabs={tabs} />;
}
