import { useState } from "react";
import { BarrierStepper } from "@/components/fidget/barrier-stepper";
import { DarkroomImage } from "@/components/fidget/darkroom-image";
import { FerrofluidButton } from "@/components/fidget/ferrofluid-button";
import { FrostProgress } from "@/components/fidget/frost-progress";
import { HighlighterCalendar } from "@/components/fidget/highlighter-calendar";
import { IronFilings } from "@/components/fidget/iron-filings";
import { LenticularCompare } from "@/components/fidget/lenticular-compare";
import { MercurySwitch } from "@/components/fidget/mercury-switch";

const grey = { src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='480' height='331'%3E%3Crect width='480' height='331' fill='%23888'/%3E%3C/svg%3E", alt: "Grey" };
const calls: Record<string, unknown[]> = {};
const log = (name: string) => (v?: unknown) => void (calls[name] ??= []).push(v);

/** What the demos cannot show: callbacks, a parent that says no, and props that change later. Only scripts/test.mjs opens it. */
export default function Checks() {
  const [b, setB] = useState(false);
  Object.assign(globalThis, { calls });
  return (
    <div>
      <button type="button" id="change" onClick={() => setB(true)}>Change the props</button>
      <div id="barrier"><BarrierStepper label="Seats" defaultValue={1} max={3} onChange={log("barrier")} /></div>
      <div id="mercury"><MercurySwitch label="Refused" checked={false} onChange={log("mercury")} /></div>
      <div id="ferro"><FerrofluidButton onPointerDown={() => log("ferro")()}>Press</FerrofluidButton></div>
      <div id="frost"><FrostProgress label="Upload" value={60} height={b ? 90 : 40} /></div>
      <div id="iron"><IronFilings label="Plan" options={[{ value: "a", label: "One" }, { value: "b", label: "Two" }]} density={b ? 0.6 : 2.6} /></div>
      <div id="calendar"><HighlighterCalendar label="Stay" month="2027-03" defaultValue={{ start: "2027-03-08", end: "2027-03-12" }} ink={b ? "#7cf5a5" : "#ffe600"} /></div>
      {[0.2, 0.23, 0.26, 0.29, 0.32, 0.35].map((s) => (
        <DarkroomImage key={s} src="/demo/tetons.webp" alt="" width={100} height={80} seconds={s} onDeveloped={() => log("darkroom")(s)} />
      ))}
      <div id="lenti"><LenticularCompare label="Ribs" before={grey} after={grey} /></div>
    </div>
  );
}
