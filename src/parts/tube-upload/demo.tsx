import { TubeUpload } from "@/components/fidget/tube-upload";

// Stands in for a real upload. Nothing leaves the page.
const send = async (_file: File, report: (share: number) => void) => {
  for (let i = 1; i <= 20; i++) {
    await new Promise((done) => setTimeout(done, 110));
    report(i / 20);
  }
};

export default function Demo() {
  return <TubeUpload onSend={send} />;
}
