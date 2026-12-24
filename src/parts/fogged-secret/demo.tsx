import { FoggedSecret } from "@/components/fidget/fogged-secret";

const codes = ["7K2M-QX4P", "W9TD-3HRA", "L5VC-8NEB", "J2FG-6ZUY", "R4SM-1KPW", "C8XQ-7DTH", "N3BA-5VLE", "Y6HJ-9GRF"];

export default function Demo() {
  return <FoggedSecret label="recovery codes" lines={codes} />;
}
