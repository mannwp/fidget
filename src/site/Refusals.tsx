import { useState } from "react";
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

/** The newer parts under a parent that says no, in a form that is reset, and with props that change. Only scripts/test.mjs opens it. */
export default function Refusals() {
  const [b, setB] = useState(false);
  const [open, setOpen] = useState(false);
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
      <FoldedLetter open={open} onClose={() => setOpen(false)} title="Sure?">
        <button type="button" id="pay" onClick={() => (log("pay")(), setOpen(false))}>Pay</button>
      </FoldedLetter>
      <TicketStub action="Tear" onConfirm={log("ticket")}>Once</TicketStub>
    </div>
  );
}
