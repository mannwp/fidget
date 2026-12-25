import { KnitHeatmap } from "@/components/fidget/knit-heatmap";

// Minutes of practice: longer at weekends, building up to a concert in May, with days off here and there.
const minutes = Array.from({ length: 182 }, (_, i) => {
  const luck = Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1;
  const build = 14 + 34 * Math.exp(-(((i - 128) / 34) ** 2)) + 12 * Math.exp(-(((i - 30) / 16) ** 2));
  return luck < 0.24 ? 0 : Math.round(build * (0.35 + luck * 0.9) * (i % 7 > 4 ? 1.35 : 1));
});

export default function Demo() {
  return <KnitHeatmap label="Piano practice" start="2026-01-05" values={minutes} format={(v) => (v ? `${v} min` : "a day off")} />;
}
