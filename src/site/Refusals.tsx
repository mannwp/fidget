import { useState } from "react";
import { BubbleTip } from "@/components/fidget/bubble-tip";
import { DandelionLike } from "@/components/fidget/dandelion-like";
import { FanDeck } from "@/components/fidget/fan-deck";
import { GaltonChart } from "@/components/fidget/galton-chart";
import { MoireKnob } from "@/components/fidget/moire-knob";
import { SundialPicker } from "@/components/fidget/sundial-picker";
import { TubeUpload } from "@/components/fidget/tube-upload";
import { FlipdotTimer } from "@/components/fidget/flipdot-timer";
import { FoldedLetter } from "@/components/fidget/folded-letter";
import { ForeEdge } from "@/components/fidget/fore-edge";
import { MagnetList } from "@/components/fidget/magnet-list";
import { NeedleFilter } from "@/components/fidget/needle-filter";
import { ReelPlayer } from "@/components/fidget/reel-player";
import { StressRange } from "@/components/fidget/stress-range";
import { TapeMeasure } from "@/components/fidget/tape-measure";
import { TicketStub } from "@/components/fidget/ticket-stub";
import { WetSignature } from "@/components/fidget/wet-signature";

const calls: Record<string, unknown[]> = {};
const log = (name: string) => (v?: unknown) => void (calls[name] ??= []).push(v);
const list = [{ id: "a", label: "First" }, { id: "b", label: "Second" }];

const paints = [{ name: "Red", color: "#a33" }, { name: "Green", color: "#3a3" }, { name: "Blue", color: "#33a" }];
/** The newer parts under a parent that says no, in a form that is reset, and with props that change. Only scripts/test.mjs opens it. */
export default function Refusals() {
  const [b, setB] = useState(false);
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  Object.assign(globalThis, { calls });
  return (
    <div>
      <div id="no">
        <StressRange label="Range" value={[20, 80]} onChange={log("range")} />
        <TapeMeasure label="Note" limit={20} value="Kept" onChange={log("note")} />
        <ForeEdge label="Pages" pages={3} page={1} onChange={log("page")} />
        <MagnetList label="Order" value={list} onChange={log("order")} />
        <NeedleFilter label="Filter" filters={["Dogs"]} items={[{ id: "x", label: "Walk", tags: [] }]} value={[]} onChange={log("filter")} />
      </div>
      <form id="form" onSubmit={(e) => e.preventDefault()}>
        <StressRange label="Range" name="range" defaultValue={[20, 80]} />
        <TapeMeasure label="Note" name="note" limit={20} defaultValue="Kept" />
        <StressRange label="Small" name="small" max={10} />
        <NeedleFilter label="Filter" filters={["Dogs"]} items={[{ id: "x", label: "Walk", tags: [] }]} />
        <WetSignature label="Sign" name="sign" />
        <button type="reset">Reset</button>
      </form>
      <FlipdotTimer label="Short" seconds={1} onDone={log("done")} />
      <button type="button" id="change" onClick={() => setB(true)}>Change the props</button>
      <div id="ink"><WetSignature label="Ink" ink={b ? "#ff0000" : "#23346b"} /></div>
      <ReelPlayer src={`/demo/tape-loop.mp3${b ? "?next" : ""}`} title="Tape" onPlaying={log("playing")} />
      <button type="button" id="open" onClick={() => setOpen(true)}>Open</button>
      <FoldedLetter open={open} onClose={() => (log("close")(), setOpen(false))} title="Sure?">
        <button type="button" id="pay" onClick={() => (log("pay")(), setOpen(false))}>Pay</button>
      </FoldedLetter>
      <TicketStub action="Tear" onConfirm={log("ticket")}>Once</TicketStub>
      <div id="held">
        <SundialPicker label="Held time" value="10:00" onChange={log("time")} />
        <MoireKnob label="Held level" value={40} onChange={log("level")} />
        <FanDeck label="Held paint" colors={paints} value="Red" onChange={log("paint")} />
        <DandelionLike label="Held like" liked={false} onChange={log("like")} />
      </div>
      <form id="again">
        <SundialPicker label="Time" name="time" defaultValue="10:00" />
        <MoireKnob label="Level" defaultValue={40} />
        <FanDeck label="Paint" name="paint" colors={paints} defaultValue="Red" />
      </form>
      <div id="tube"><TubeUpload accept=".pdf, image/*" onSend={(file, report) => { log("sent")(file.name); report(0.5); return Promise.reject(new Error("offline")); }} /></div>
      <FanDeck label="No paint" className="off" colors={paints} disabled />
      <BubbleTip tip="Eight letters"><input id="told" aria-label="Told" aria-describedby="why" /></BubbleTip>
      <div id="pour">
        <button type="button" onClick={() => setMore(true)}>More</button>
        <GaltonChart label="Poured" each={1} data={[200, 800, more ? 700 : 400].map((value, i) => ({ label: `${i}`, value }))} />
      </div>
    </div>
  );
}
