import { FanDeck } from "@/components/fidget/fan-deck";

const paints = [
  { name: "Brick dust", color: "#a4452f" },
  { name: "Marmalade", color: "#d9772b" },
  { name: "Old piano", color: "#e6c98b" },
  { name: "Pear skin", color: "#a9ad4f" },
  { name: "Wet moss", color: "#51683f" },
  { name: "Harbour", color: "#2f6470" },
  { name: "Blue hour", color: "#3b4f86" },
  { name: "Fig", color: "#5b3550" },
  { name: "Plaster", color: "#dcb3a2" },
];

export default function Demo() {
  return <FanDeck label="Wall colour" colors={paints} defaultValue="Harbour" />;
}
