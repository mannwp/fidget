import { LenticularCompare } from "@/components/fidget/lenticular-compare";

export default function Demo() {
  return (
    <LenticularCompare
      label="Compare day and night"
      before={{ src: "/demo/earth-day.webp", alt: "The Mediterranean by day" }}
      after={{ src: "/demo/earth-night.webp", alt: "The Mediterranean at night, with city lights" }}
      defaultValue={22}
    />
  );
}
