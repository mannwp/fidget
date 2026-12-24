import { toast, VellumToasts } from "@/components/fidget/vellum-toasts";

export default function Demo() {
  return (
    <div className="demo-col" style={{ paddingTop: 70, justifyItems: "center" }}>
      <VellumToasts position="inline" />
      <div className="demo-row">
        <button className="demo-btn" onClick={() => toast("Invoice sent", { tone: "success", detail: "Due on 14 March" })}>Send invoice</button>
        <button className="demo-btn" onClick={() => toast("Card declined", { tone: "error", detail: "Try another card or call your bank" })}>Charge card</button>
        <button className="demo-btn" onClick={() => toast("Mira joined the project", { detail: "Can edit" })}>Invite Mira</button>
      </div>
    </div>
  );
}
