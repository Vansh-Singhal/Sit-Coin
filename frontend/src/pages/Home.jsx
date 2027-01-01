import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Eye, EyeOff, HandCoins, QrCode, SendHorizontal } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { Avatar, Balance } from "@/components/glass/Bits";
import { Glass } from "@/components/glass/Glass";
import MyQR from "@/components/payments/MyQR";
import PaymentList from "@/components/payments/PaymentList";
import QuickBox from "@/components/payments/QuickBox";
import WithSidePanel from "@/components/payments/WithSidePanel";
import Notices from "@/components/shared/Notices";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useAction } from "@/hooks/useAction";
import { useOpenPayment } from "@/hooks/useOpenPayment";
import { useWide } from "@/hooks/useWide";
import { refresh } from "@/redux/authSlice";
import { setHideBalance } from "@/redux/uiSlice";
import api from "@/utils/api";
import { firstName, rupees } from "@/utils/format";
import { monthSoFar } from "@/utils/insights";
import { needsAnswer } from "@/utils/payment";

function Hero({ onQr }) {
  const wide = useWide();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const hidden = useSelector((state) => state.ui.hideBalance);
  const transactions = useSelector((state) => state.payments.transactions);
  const { sent, received, before } = monthSoFar(transactions);
  const change = sent - before;
  return (
    <Glass morph="main" className="hero" inner="px-5 pb-5 pt-4 min-[1080px]:px-8 min-[1080px]:pb-8 min-[1080px]:pt-5">
      <button type="button" className="inline-flex min-h-11 items-center gap-2 text-sm text-mut" aria-pressed={hidden} onClick={() => dispatch(setHideBalance(!hidden))}>
        Balance {hidden ? <EyeOff size={18} /> : <Eye size={18} />}<span className="sr-only">Hide balance</span>
      </button>
      <Balance paise={user.balance} hidden={hidden} />
      <p className="mb-5 mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <span className="flex items-center gap-1"><ArrowDownLeft size={18} aria-hidden="true" />{rupees(received)} in</span>
        <span className="flex items-center gap-1"><ArrowUpRight size={18} aria-hidden="true" />{rupees(sent)} out this month</span>
        {wide && before > 0 && change !== 0 && <span className="text-mut">{rupees(Math.abs(change))} {change < 0 ? "less" : "more"} than this time last month</span>}
        {user.onHold > 0 && <span className="text-mut">{rupees(user.onHold)} on hold</span>}
      </p>
      <div className={wide ? "flex gap-2" : "grid grid-cols-3 gap-2 max-[359px]:[&_svg]:hidden"}>
        <Button className={wide ? "" : "!px-2"} asChild><Link to="/send"><SendHorizontal size={18} /> Send{wide && " money"}</Link></Button>
        <Button className={wide ? "" : "!px-2"} variant="glass" asChild><Link to="/ask"><HandCoins size={18} /> Ask{wide && " or split"}</Link></Button>
        <Button className={wide ? "" : "!px-2"} variant="glass" onClick={onQr}><QrCode size={18} /> My QR</Button>
      </div>
    </Glass>
  );
}

// Things only this person can settle: money others asked for, and payments others want back.
function NeedsYou() {
  const { transactions, requests } = useSelector((state) => state.payments);
  const navigate = useNavigate();
  const openPayment = useOpenPayment();
  const dispatch = useDispatch();
  const [run, busy] = useAction();
  const asks = requests.filter((r) => !r.mine && r.status === "open");
  const undos = transactions.filter(needsAnswer);
  if (!asks.length && !undos.length) return null;

  const decline = (r) =>
    run(async () => {
      await api.post(`/request/${r.id}/decline`);
      toast.success(`Declined ${firstName(r.other)}'s request`);
      await dispatch(refresh(true));
    });

  const Item = ({ person, title, note, children }) => (
    <li className="flex flex-wrap items-center gap-3 border-t border-line py-3 first:border-0">
      <Avatar person={person} />
      <span className="min-w-[150px] flex-1"><b className="block">{title}</b>{note && <small>{note}</small>}</span>
      <span className="flex gap-2 max-[1079px]:w-full max-[1079px]:[&>*]:flex-1">{children}</span>
    </li>
  );

  return (
    <Glass inner="px-5 pb-2 pt-5 min-[1080px]:px-6">
      <h2>Needs you</h2>
      <ul>
        {undos.map((p) => (
          <Item key={p.id} person={p.other} title={`${firstName(p.other)} wants ${rupees(p.amount)} back`} note={p.reversal.note || "They say it was a mistake"}>
            <Button variant="chip" onClick={() => openPayment(p.id)}>See what happened</Button>
          </Item>
        ))}
        {asks.map((r) => (
          <Item key={r.id} person={r.other} title={`${firstName(r.other)} asked for ${rupees(r.amount)}`} note={r.note}>
            <Button variant="chip" disabled={busy} onClick={() => decline(r)}>Decline</Button>
            <Button variant="chip" className="!bg-(--act) !text-(--onact)" onClick={() => navigate(`/send?request=${r.id}`)}>Pay</Button>
          </Item>
        ))}
      </ul>
    </Glass>
  );
}

function People() {
  const people = useSelector((state) => state.payments.people);
  if (!people.length) return null;
  return (
    <nav aria-label="Pay someone again" className="strip min-[1080px]:!mx-0 min-[1080px]:!px-1">
      {people.slice(0, 8).map((p) => (
        <Link key={p.id} to={`/send?to=${p.id}`} className="grid w-18 flex-none justify-items-center content-start gap-2 rounded-lg py-1 text-center text-sm">
          <Avatar person={p} className="!h-12 !w-12 !text-base" />
          <span className="line-clamp-2 leading-4">{people.filter((o) => firstName(o) === firstName(p)).length > 1 ? p.fullname : firstName(p)}</span>
        </Link>
      ))}
    </nav>
  );
}

export default function Home() {
  const wide = useWide();
  const user = useSelector((state) => state.auth.user);
  const transactions = useSelector((state) => state.payments.transactions);
  const [qr, setQr] = useState(false);
  const recent = (selected) => (
    <>
      <div className="mb-1 mt-2 flex items-center justify-between min-[1080px]:mt-0 min-[1080px]:px-3">
        <h2>Recent payments</h2>
        <Link className="link" to="/history">See all <ChevronRight size={18} /></Link>
      </div>
      <PaymentList payments={transactions.slice(0, wide ? 6 : 5)} selected={selected} empty="Your payments will show here" />
    </>
  );

  return (
    <div className="page home">
      {!wide && <i className="coin-at" />}
      {wide ? <h1 className="sr-only" tabIndex={-1}>Home</h1> : (
        <header className="flex items-center justify-between"><h1 tabIndex={-1}>Home</h1><Notices /></header>
      )}
      <WithSidePanel first={transactions[0]}>
        {(selected) => (
          <div className="relative grid gap-4 min-[1080px]:gap-6">
            {wide && <i className="coin-at" />}
            <Hero onQr={() => setQr(true)} />
            <QuickBox />
            <NeedsYou />
            <People />
            {wide ? <Glass inner="px-3 pb-3 pt-4">{recent(selected)}</Glass> : <section>{recent(selected)}</section>}
          </div>
        )}
      </WithSidePanel>
      <Dialog open={qr} onClose={() => setQr(false)} title={`Pay ${firstName(user)}`} description="Scan this with Payfikar">
        <MyQR />
        <Button wide className="mt-4" onClick={() => setQr(false)}>Done</Button>
      </Dialog>
    </div>
  );
}
