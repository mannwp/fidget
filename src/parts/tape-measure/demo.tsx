import { TapeMeasure } from "@/components/fidget/tape-measure";

export default function Demo() {
  return <TapeMeasure label="Note for the courier" name="note" limit={120} defaultValue="Blue door behind the bakery. The bell is broken, so please knock." />;
}
