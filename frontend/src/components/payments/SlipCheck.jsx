import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { rupees } from "@/utils/format";

// Shown when a payment looks like a slip.
export default function SlipCheck({ warnings, person, amount, busy, onClose, onSend, onSwitch }) {
  const instead = warnings?.find((w) => w.instead)?.instead;
  return (
    <Dialog open={Boolean(warnings)} onClose={onClose} title="Does this look right?" description={`${rupees(amount)} to ${person?.fullname ?? ""}`}>
      <ul className="my-5 grid gap-2">
        {warnings?.map((w) => <li key={w.code} className="rounded-2xl bg-track px-4 py-3">{w.text}</li>)}
      </ul>
      <div className="grid gap-2.5">
        {instead && <Button wide className="!whitespace-normal" onClick={() => onSwitch(instead)}>Pay {instead.fullname} instead</Button>}
        <Button wide variant={instead ? "glass" : "primary"} onClick={onClose}>Change it</Button>
        <Button wide variant="glass" disabled={busy} onClick={onSend}>Yes, send to {person?.fullname}</Button>
      </div>
      <p className="mt-4 text-center"><small>If you send it, we hold it for 60 seconds so you can still cancel.</small></p>
    </Dialog>
  );
}
