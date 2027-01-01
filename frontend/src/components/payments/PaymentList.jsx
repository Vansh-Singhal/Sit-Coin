import { Avatar, Empty, MiniRing } from "@/components/glass/Bits";
import { Row } from "@/components/glass/Glass";
import { useOpenPayment } from "@/hooks/useOpenPayment";
import { useWide } from "@/hooks/useWide";
import { cn } from "@/lib/utils";
import { MODES } from "@/utils/constant";
import { day, dayAndTime, rupees } from "@/utils/format";
import { canUndo, paymentTag, undoDays, undoText } from "@/utils/payment";

function PaymentRow({ payment: p, selected, onOpen, wide }) {
  const tag = paymentTag(p);
  const undo = !tag && canUndo(p);
  const gone = ["cancelled", "failed", "reversed"].includes(p.status);
  const amount = <span className={cn("whitespace-nowrap text-right font-medium", !p.out && !gone && "text-good", gone && "text-mut")}>{p.out ? "−" : "+"}{rupees(p.amount)}</span>;
  const label = tag && <span className={cn("tag", tag[1])}>{tag[0]}</span>;

  return (
    <Row morph={wide ? undefined : `payment-${p.id}`} className="wide-row" aria-current={wide && selected ? "true" : undefined} onClick={() => onOpen(p.id)}>
      <Avatar person={p.other} />
      <span className="n">
        <b>{p.other.fullname}</b>
        {!wide && <small>{day(p.createdAt)}{undo ? `, ${undoText(p)}` : ""}</small>}
      </span>
      {wide ? (
        <>
          <span className="text-mut">{MODES[p.mode]}</span>
          <span className="text-mut">{dayAndTime(p.createdAt)}</span>
          <span className="flex items-center gap-2 text-sm">{label}{undo && <><MiniRing days={undoDays(p)} />{undoText(p)}</>}</span>
        </>
      ) : undo && <MiniRing days={undoDays(p)} />}
      {wide ? amount : <span className="end">{amount}{label}</span>}
    </Row>
  );
}

export default function PaymentList({ payments, empty = "Nothing here yet", selected }) {
  const wide = useWide();
  const open = useOpenPayment();
  if (!payments.length) return <Empty>{empty}</Empty>;
  return (
    <div className="rows">
      {payments.map((p) => <PaymentRow key={p.id} payment={p} wide={wide} selected={p.id === selected} onOpen={open} />)}
    </div>
  );
}
