import { HighlighterCalendar } from "@/components/fidget/highlighter-calendar";

export default function Demo() {
  return <HighlighterCalendar label="Your stay" month="2027-03" defaultValue={{ start: "2027-03-11", end: "2027-03-23" }} />;
}
