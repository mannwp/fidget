import { useState } from "react";
import { BlownFuse } from "@/components/fidget/blown-fuse";
import { BarrierStepper } from "@/components/fidget/barrier-stepper";
import { DarkroomImage } from "@/components/fidget/darkroom-image";
import { FerrofluidButton } from "@/components/fidget/ferrofluid-button";
import { FoldedStars } from "@/components/fidget/folded-stars";
import { FrostProgress } from "@/components/fidget/frost-progress";
import { HarpChart } from "@/components/fidget/harp-chart";
import { HighlighterCalendar } from "@/components/fidget/highlighter-calendar";
import { IronFilings } from "@/components/fidget/iron-filings";
import { LenticularCompare } from "@/components/fidget/lenticular-compare";
import { LetterpressField } from "@/components/fidget/letterpress-field";
import { MercurySwitch } from "@/components/fidget/mercury-switch";
import { PrismSlider } from "@/components/fidget/prism-slider";
import { RopePassword } from "@/components/fidget/rope-password";
import { toast, VellumToasts } from "@/components/fidget/vellum-toasts";
import { WaxSeal } from "@/components/fidget/wax-seal";
import { CrystalButton } from "@/components/fidget/crystal-button";
import { ZipAccordion } from "@/components/fidget/zip-accordion";

const grey = { src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='480' height='331'%3E%3Crect width='480' height='331' fill='%23888'/%3E%3C/svg%3E", alt: "Grey" };
const calls: Record<string, unknown[]> = {};
const log = (name: string) => (v?: unknown) => void (calls[name] ??= []).push(v);

/** What the demos cannot show: callbacks, a parent that says no, and props that change later. Only scripts/test.mjs opens it. */
export default function Checks() {
  const [b, setB] = useState(false);
  Object.assign(globalThis, { calls, toast });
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
        <DarkroomImage key={s} src="/demo/cat-shades.webp" alt="" width={100} height={80} seconds={s} onDeveloped={() => log("darkroom")(s)} />
      ))}
      <div id="odd">
        <BarrierStepper label="Below" min={5} max={9} onChange={log("below")} />
        <PrismSlider label="Tiny" max={1} step={0.1} />
        <PrismSlider label="Not a number" value={b ? 60 : NaN} />
        <div id="harp"><HarpChart label="Shorter" data={["M", "T", "W", "T", "F", "S", "S"].slice(0, b ? 3 : 7).map((d, i) => ({ label: d, value: i }))} /></div>
        <HarpChart label="Empty" data={[]} />
        <HighlighterCalendar label="Gold" month="2027-04" ink="gold" />
        <div id="crystal"><CrystalButton seconds={0.3} reset={200} onConfirm={log("crystal")}>Hold</CrystalButton></div>
      </div>
      <div id="own">
        <BlownFuse title="Your own markup" onRetry={() => Promise.resolve()}>Please <strong>check</strong> it. <button type="button">Help</button></BlownFuse>
        <ZipAccordion items={["Zip one", "Zip two"].slice(b ? 1 : 0).map((title) => ({ title, content: <><h4>Inside</h4><button type="button">Contact us</button><strong>bold</strong></> }))} />
        {/* The same tags with nothing around them. */}
        <div id="plain"><h4>Inside</h4><button type="button">Contact us</button><strong>bold</strong></div>
      </div>
      <form id="form" onSubmit={(e) => e.preventDefault()}>
        <LetterpressField label="Name" defaultValue="Ines" />
        <LetterpressField label="Pin" type="password" defaultValue="hunter2" />
        <RopePassword label="Password" />
        <WaxSeal label="Agree" />
        <FoldedStars label="Rate" defaultValue={2} />
        <button type="reset">Reset</button>
      </form>
      <VellumToasts />
      <div id="lenti"><LenticularCompare label="Ribs" before={grey} after={grey} /></div>
    </div>
  );
}
