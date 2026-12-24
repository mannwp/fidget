import { LenticularCompare } from "@/components/fidget/lenticular-compare";

export default function Demo() {
  return (
    <LenticularCompare
      label="Compare day and night"
      before={{ src: "/demo/camp-day.webp", alt: "Pixel art of a fox beside a cabin and a pond by day" }}
      after={{ src: "/demo/camp-night.webp", alt: "The same place at night, with the fox asleep by a campfire" }}
      defaultValue={22}
    />
  );
}
