import { BubbleTip } from "@/components/fidget/bubble-tip";

export default function Demo() {
  return (
    <div className="demo-row">
      <BubbleTip tip="Saves a copy to this device">
        <button className="demo-btn">Export</button>
      </BubbleTip>
      <BubbleTip tip="Only you can see this">
        <button className="demo-btn" data-quiet>Private</button>
      </BubbleTip>
    </div>
  );
}
