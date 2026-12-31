import { useSelector } from "react-redux";
import { Glass } from "@/components/glass/Glass";
import PaymentList from "@/components/payments/PaymentList";
import WithSidePanel from "@/components/payments/WithSidePanel";
import Notices from "@/components/shared/Notices";
import { useWide } from "@/hooks/useWide";
import { canUndo, needsAnswer } from "@/utils/payment";

export default function Undo() {
  const wide = useWide();
  const transactions = useSelector((state) => state.payments.transactions);
  const answer = transactions.filter(needsAnswer);
  const open = transactions.filter((p) => canUndo(p) || p.status === "held");
  const asked = transactions.filter((p) => p.out && p.reversal);

  const content = (selected) => {
    const part = (title, list, empty) => <section className="mt-5"><h2 className="mb-2 px-1 min-[1080px]:px-3">{title}</h2><PaymentList payments={list} selected={selected} empty={empty} /></section>;
    return (
      <>
        <header className="flex min-h-[46px] items-center justify-between min-[1080px]:px-3"><h1 tabIndex={-1}>Undo</h1>{!wide && <Notices />}</header>
        {answer.length > 0 && part("Asked of you", answer)}
        {part("Still in time", open, "No payments you can take back right now.")}
        {part("You asked for these", asked, "You haven't taken anything back.")}
      </>
    );
  };

  return (
    <div className="page">
      <WithSidePanel first={answer[0] ?? open[0] ?? asked[0]}>{(selected) => (wide ? <Glass className="plain" inner="px-4 pb-4 pt-5">{content(selected)}</Glass> : content(selected))}</WithSidePanel>
    </div>
  );
}
