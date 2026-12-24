import { ZipAccordion } from "@/components/fidget/zip-accordion";

const items = [
  { title: "Can I send it back?", content: "Yes, within 30 days. Keep the box, print the label from your order page and drop it at any post office." },
  { title: "How do I wash it?", content: "Cold, inside out, with the zip closed. Hang it up to dry. The wax finish does not like a dryer." },
  { title: "Do you repair old ones?", content: "We do, for as long as we have the cloth. Send a photo first and we will tell you what it costs." },
];

export default function Demo() {
  return (
    <div style={{ width: "100%", maxWidth: 520, minHeight: 350 }}>
      <ZipAccordion items={items} defaultOpen={0} />
    </div>
  );
}
