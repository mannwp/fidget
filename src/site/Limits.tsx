import { useState } from "react";
import { ChromaStepper } from "@/components/fidget/chroma-stepper";
import { CrystalButton } from "@/components/fidget/crystal-button";
import { FanDeck } from "@/components/fidget/fan-deck";
import { FocusTabs } from "@/components/fidget/focus-tabs";
import { FoldedLetter } from "@/components/fidget/folded-letter";
import { ForeEdge } from "@/components/fidget/fore-edge";
import { GaltonChart } from "@/components/fidget/galton-chart";
import { IronFilings } from "@/components/fidget/iron-filings";
import { KnitHeatmap } from "@/components/fidget/knit-heatmap";
import { MembraneMenu } from "@/components/fidget/membrane-menu";
import { MoireKnob } from "@/components/fidget/moire-knob";
import { PrismSlider } from "@/components/fidget/prism-slider";
import { PunchCode } from "@/components/fidget/punch-code";
import { RopePassword } from "@/components/fidget/rope-password";
import { StressRange } from "@/components/fidget/stress-range";
import { SundialPicker } from "@/components/fidget/sundial-picker";
import { TapeMeasure } from "@/components/fidget/tape-measure";
import { WaxSeal } from "@/components/fidget/wax-seal";

const calls: Record<string, unknown[]> = {};
const log = (name: string) => (v?: unknown) => void (calls[name] ??= []).push(v);
const paints = [{ name: "Red", color: "#a33" }, { name: "Green", color: "#3a3" }];

/** Values at and past the edge of what a part takes, and what the page around it adds. Only scripts/test.mjs opens it. */
export default function Limits() {
  const [open, setOpen] = useState(false);
  const [late, setLate] = useState(false);
  const [page, setPage] = useState(2);
  Object.assign(globalThis, { calls });
  return (
    <div>
      <form id="form" onSubmit={(e) => e.preventDefault()}>
        <SundialPicker label="Afternoon" name="late" min="12:00" />
        <SundialPicker label="Long steps" name="steps" min="09:00" max="18:00" step={50} defaultValue="09:00" />
        <SundialPicker label="Held time" value="14:30" onChange={log("time")} />
        <FanDeck label="Unknown" name="paint" colors={paints} value="" onChange={log("paint")} />
        <FanDeck label="Held paint" name="held" colors={paints} value="Green" onChange={log("held")} />
        <MoireKnob label="Held level" value={40} onChange={log("level")} />
        <TapeMeasure label="No words" limit={3} defaultValue="Too long" count={() => ""} />
        <p id="hint">Look in your mail</p>
        <PunchCode label="Code" aria-describedby="hint" />
        <RopePassword label="Password" aria-describedby="hint" />
      </form>
      <MoireKnob label="By fifteen" step={15} onChange={log("fifteen")} />
      <SundialPicker label="No step" step={0} onChange={log("minute")} />
      <div id="marked"><WaxSeal label="Marked" mark="R" /></div>
      <PrismSlider label="Between" step={10} value={33} format={(v) => `${v} percent`} />
      <div id="range"><StressRange label="Slow" step={10} defaultValue={[20, 80]} onChange={log("range")} /></div>
      <FocusTabs label="Held tabs" value="a" onChange={log("tab")} tabs={["a", "b", "c"].map((id) => ({ id, label: `Tab ${id}`, content: id }))} />
      <ChromaStepper steps={["One", "Two"]} current={0} onChange={log("step")} />
      <div id="once"><CrystalButton seconds={0.1} reset={0} onConfirm={log("crystal")}>Once</CrystalButton></div>
      <div id="again"><CrystalButton seconds={0.1} reset={300} onConfirm={log("again")}>Again</CrystalButton></div>
      <button type="button" id="late" onClick={() => setLate(true)}>The data arrives</button>
      <div id="later">
        <IronFilings label="No options" options={[]} />
        {!late && <IronFilings label="Leaves" options={[{ value: "a", label: "One" }]} />}
        <GaltonChart label="Late chart" data={late ? [{ label: "Mon", value: 40 }, { label: "Tue", value: 90 }] : []} />
        <KnitHeatmap label="Late days" start="2026-01-05" values={late ? Array.from({ length: 70 }, (_, i) => i % 5) : []} />
      </div>
      <div id="book" onClick={(e) => e.preventDefault()}><ForeEdge label="Book" pages={3} page={page} onChange={setPage} href={(n) => `?page=${n}`} /></div>
      <MembraneMenu items={[{ label: "Archive" }]}><b>More</b> choices</MembraneMenu>
      <button type="button" id="open" onClick={() => setOpen(true)}>Open</button>
      {open && <FoldedLetter open onClose={() => (log("close")(), setOpen(false))} title="Taken away">Bye</FoldedLetter>}
    </div>
  );
}
