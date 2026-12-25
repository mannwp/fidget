import { useState } from "react";
import { TicketStub } from "@/components/fidget/ticket-stub";

export default function Demo() {
  const [ticket, setTicket] = useState(1);
  return (
    <div className="demo-col">
      <TicketStub key={ticket} action="Pull to use" done="Good trip">
        <strong style={{ fontSize: 22 }}>Harbour ferry</strong>
        <span>One crossing, any day</span>
      </TicketStub>
      <button className="demo-btn" data-quiet onClick={() => setTicket(ticket + 1)}>New ticket</button>
    </div>
  );
}
