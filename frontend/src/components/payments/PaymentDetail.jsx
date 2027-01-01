import { useEffect, useState } from "react";
import { ArrowDownLeft, Check, Undo2 } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { Avatar, KeyValue, Meters, Ring } from "@/components/glass/Bits";
import { Glass } from "@/components/glass/Glass";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { useAction } from "@/hooks/useAction";
import { useNow } from "@/hooks/useNow";
import { useWide } from "@/hooks/useWide";
import { cn } from "@/lib/utils";
import { refresh } from "@/redux/authSlice";
import { putTransaction } from "@/redux/paymentSlice";
import { flipCoin } from "@/redux/uiSlice";
import api from "@/utils/api";
import { MODES, REASONS, reasonLabel } from "@/utils/constant";
import { dayAndTime, firstName, rupees, timeLeft } from "@/utils/format";
import { canUndo, isOpen, needsAnswer, undoDays } from "@/utils/payment";

const Say = ({ title, children, tone }) => (
  <div className="my-4 text-center">
    <h2 className={tone}>{title}</h2>
    {children && <small className="mt-1 block text-balance">{children}</small>}
  </div>
);

const Actions = ({ children }) => <div className="mt-4 grid gap-2">{children}</div>;

// The payment is on its way and can still be stopped.
function HeldPayment({ payment, name }) {
  const dispatch = useDispatch();
  const [run, busy] = useAction();
  const now = useNow(500);
  const seconds = Math.max(0, Math.ceil((new Date(payment.releaseAt) - now) / 1000));

  useEffect(() => {
    if (seconds) return;
    const timer = setInterval(() => dispatch(refresh(true)).catch(() => {}), 1500);
    return () => clearInterval(timer);
  }, [seconds, dispatch]);

  const cancel = () =>
    run(async () => {
      const { data } = await api.post(`/transaction/${payment.id}/cancel`);
      dispatch(putTransaction(data.transaction));
      toast.success(`Cancelled. ${rupees(payment.amount)} never left`);
      await dispatch(refresh(true));
    });

  return (
    <>
      <Ring part={Math.min(1, seconds / 60)}><b>{seconds}s</b><small>until it leaves</small></Ring>
      <Say title={`Holding this for ${name}`}>We noticed something unusual, so you have a minute to change your mind.</Say>
      <Actions><Button wide disabled={busy || !seconds} onClick={cancel}>{seconds ? "Cancel this payment" : "Sending now…"}</Button></Actions>
    </>
  );
}

// Pick a reason and see what will happen before asking.
function UndoForm({ payment, name, onClose }) {
  const dispatch = useDispatch();
  const [run, busy] = useAction();
  const [outcomes, setOutcomes] = useState(null);
  const [reason, setReason] = useState("wrong_person");
  const [note, setNote] = useState("");

  useEffect(() => {
    run(async () => setOutcomes((await api.get(`/reversal/preview/${payment.id}`)).data.outcomes));
  }, [payment.id, run]);

  const outcome = outcomes?.[reason];
  const next = {
    refunded: ["You get it back now", `Get ${rupees(payment.amount)} back`],
    asked: [`We ask ${name} first`, `Ask ${name} to return it`],
    review: ["Our team looks at it", "Ask our team"],
  }[outcome?.route];

  const submit = () =>
    run(async () => {
      const { data } = await api.post("/reversal/create", { transaction: payment.id, reason, note });
      if (data.reversal.status === "refunded") {
        dispatch(flipCoin());
        toast.success(`Befikar. ${rupees(data.reversal.refunded)} is back`);
      } else {
        toast.success(data.reversal.status === "asked" ? `We asked ${name}` : "Sent to our team");
      }
      await dispatch(refresh(true));
      onClose();
    });

  return (
    <>
      <h2 className="mb-3 mt-5 text-center">What went wrong?</h2>
      <div className="flex flex-wrap gap-2">
        {REASONS.map(([key, label]) => <Button key={key} variant="chip" aria-pressed={key === reason} onClick={() => setReason(key)}>{label}</Button>)}
      </div>
      <Field className="mt-3" as="textarea" rows={2} maxLength={200} label={`Message for ${name} and our team (optional)`} value={note} onChange={(e) => setNote(e.target.value)} />
      {outcome && (
        <div className="mt-5" aria-live="polite">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div><h3>{next[0]}</h3><small>{outcome.why}</small></div>
            <p className="flex-none text-right"><b className="text-2xl">{outcome.score}</b><small> of 100</small></p>
          </div>
          <Meters parts={outcome.parts} />
        </div>
      )}
      <Actions>
        <Button wide disabled={busy || !outcome} onClick={submit}>{next?.[1] ?? "Checking your payments…"}</Button>
        <Button wide variant="glass" onClick={onClose}>Keep the payment</Button>
      </Actions>
    </>
  );
}

// The other side: someone says they paid by mistake.
function AnswerUndo({ payment, name }) {
  const dispatch = useDispatch();
  const [run, busy] = useAction();
  const [keeping, setKeeping] = useState(false);
  const [note, setNote] = useState("");
  const { reversal } = payment;
  const balance = useSelector((state) => state.auth.user.balance);
  const available = Math.min(reversal.amount, reversal.held + balance);

  const reply = (answer) =>
    run(async () => {
      await api.post(`/reversal/${reversal.id}/reply`, { answer, note });
      toast.success(answer === "return" ? `Returned ${rupees(available)} to ${name}` : "Our team will look at both sides");
      await dispatch(refresh(true));
    });

  return (
    <>
      <Say title={`${name} says this was a mistake`}>
        {reversal.status === "asked" ? `Please answer within ${timeLeft(reversal.respondBy)}. ${reversal.held ? "The money is on hold until then." : ""}` : "Our team is looking at it. Your answer helps them decide."}
      </Say>
      <KeyValue label="Reason">{reasonLabel(reversal.reason)}</KeyValue>
      {reversal.note && <KeyValue label="Message">{reversal.note}</KeyValue>}
      {keeping && <Field className="mt-2" as="textarea" rows={2} maxLength={200} autoFocus label="What was the payment for?" value={note} onChange={(e) => setNote(e.target.value)} />}
      <Actions>
        {keeping ? (
          <>
            <Button wide disabled={busy || !note.trim()} onClick={() => reply("keep")}>Send to our team</Button>
            <Button wide variant="glass" onClick={() => setKeeping(false)}>Back</Button>
          </>
        ) : (
          <>
            <Button wide disabled={busy || !available} onClick={() => reply("return")}>Return {rupees(available)}</Button>
            <Button wide variant="glass" onClick={() => setKeeping(true)}>This was meant for me</Button>
          </>
        )}
      </Actions>
    </>
  );
}

// Where an open request stands, for the person who asked.
function OpenRequest({ payment, name }) {
  const dispatch = useDispatch();
  const [run, busy] = useAction();
  const { reversal: r } = payment;
  const asked = r.status === "asked";

  const withdraw = () =>
    run(async () => {
      await api.post(`/reversal/${r.id}/withdraw`);
      toast.success("Request withdrawn");
      await dispatch(refresh(true));
    });

  const steps = [
    ["You asked", reasonLabel(r.reason), true],
    r.reply
      ? [`${name} says it was not a mistake`, r.reply.note || "", true]
      : asked
        ? [`Waiting for ${name}`, `${timeLeft(r.respondBy)} left to reply. ${r.held ? `${rupees(r.held)} is on hold, so it can't be spent.` : ""}`, false]
        : [`${name} can still return it`, "They have been told", false],
    asked ? ["If there is no reply", "Small amounts come back to you. Larger ones go to our team.", false] : ["Our team decides", "You'll get a notice as soon as they do", false],
  ];

  return (
    <>
      <Say title={asked ? `We asked ${name}` : "Our team is checking"}>Undo score {r.score} of 100</Say>
      <ol className="steps mt-2">
        {steps.map(([title, text, done]) => <li key={title} className={cn(done && "done")}><b>{title}</b><small>{text}</small></li>)}
      </ol>
      <Actions><Button wide variant="glass" disabled={busy} onClick={withdraw}>Never mind, keep the payment</Button></Actions>
    </>
  );
}

const decidedText = { score: "Your payments showed it was a mistake", receiver: "They agreed to return it", no_reply: "They did not reply in time", team: "Our team decided" };

function Settled({ payment, name }) {
  const navigate = useNavigate();
  const { reversal: r } = payment;
  const again = (label, withAmount) => (
    <Actions><Button wide variant="glass" onClick={() => navigate(`/send?to=${payment.other.id}${withAmount ? `&amount=${payment.amount / 100}` : ""}`)}>{label}</Button></Actions>
  );

  if (payment.status === "reversed") {
    const part = r.refunded < r.amount;
    return (
      <>
        <Ring part={r.refunded / r.amount}><Check size={48} className="text-good" /></Ring>
        <Say title={payment.out ? `${rupees(r.refunded)} is back with you` : `${rupees(r.refunded)} went back to ${name}`}>{part ? `Only ${rupees(r.refunded)} of ${rupees(r.amount)} was still there.` : ""}</Say>
        <KeyValue label="Reason">{reasonLabel(r.reason)}</KeyValue>
        <KeyValue label="Decided">{payment.out ? decidedText[r.decidedBy] : { receiver: "You returned it", no_reply: "No reply in time", team: "Our team", score: "Automatically" }[r.decidedBy]}</KeyValue>
        {r.teamNote && <KeyValue label="Our team says">{r.teamNote}</KeyValue>}
      </>
    );
  }
  if (payment.status === "failed") return <><Say title="No money left your account">Your balance was too low for this payment.</Say>{again("Try again", true)}</>;
  if (payment.status === "cancelled") return <><Say title="You cancelled this in time">{rupees(payment.amount)} never left your account.</Say>{again(`Send to ${name}`, false)}</>;
  if (r?.status === "refused") {
    return (
      <>
        <Say title={payment.out ? "This one wasn't refunded" : "You keep this money"}>{payment.out ? `Our team looked at both sides and left it with ${name}.` : "Our team looked at both sides."}</Say>
        <KeyValue label="Reason given">{reasonLabel(r.reason)}</KeyValue>
        {r.reply?.note && <KeyValue label={payment.out ? `${name} said` : "You said"}>{r.reply.note}</KeyValue>}
        {r.teamNote && <KeyValue label="Our team says">{r.teamNote}</KeyValue>}
      </>
    );
  }
  if (payment.out) return <><Say title={r?.status === "withdrawn" ? "You kept this payment" : "The 7 days are over"}>This payment can&apos;t be taken back any more.</Say>{again(`Pay ${name} again`, true)}</>;
  return (
    <>
      <Ring part={1}><ArrowDownLeft size={48} className="text-good" /></Ring>
      <Say title={isOpen(r) ? "Our team is checking" : "Added to your balance"}>{isOpen(r) ? "They have your answer and will decide soon." : ""}</Say>
      {!isOpen(r) && again(`Send money to ${name}`, false)}
    </>
  );
}

export default function PaymentDetail({ payment }) {
  const wide = useWide();
  const [undoing, setUndoing] = useState(false);
  const people = useSelector((state) => state.payments.people);
  const name = firstName(payment.other);
  const open = canUndo(payment);
  const usual = people.find((p) => p.id === payment.other.id && p.times > 2)?.usual;

  let body;
  if (payment.status === "held") body = <HeldPayment payment={payment} name={name} />;
  else if (needsAnswer(payment)) body = <AnswerUndo payment={payment} name={name} />;
  else if (payment.out && isOpen(payment.reversal)) body = <OpenRequest payment={payment} name={name} />;
  else if (open && undoing) body = <UndoForm payment={payment} name={name} onClose={() => setUndoing(false)} />;
  else if (open) {
    const [count, unit] = timeLeft(payment.undoUntil).split(" ");
    body = (
      <>
        <Ring days={undoDays(payment)}><b>{count} {unit}</b><small>left to undo</small></Ring>
        {payment.note && <KeyValue label="Note">{payment.note}</KeyValue>}
        {usual && <KeyValue label={`You usually send ${name}`}>{rupees(usual)}</KeyValue>}
        <Actions><Button wide onClick={() => setUndoing(true)}><Undo2 size={18} /> Take it back</Button></Actions>
      </>
    );
  } else body = <Settled payment={payment} name={name} />;

  const verb = payment.status === "failed" ? "Did not reach" : payment.out ? (payment.status === "held" ? "Sending to" : "Sent to") : "From";
  return (
    <Glass morph={wide ? undefined : `payment-${payment.id}`} className="det" inner="px-5 pb-5 pt-5 max-[1079px]:pt-12 min-[1080px]:px-6 min-[1080px]:pb-6">
      {wide ? (
        <div className="mb-2 flex items-center gap-3">
          <Avatar person={payment.other} />
          <div className="min-w-0"><b className="block truncate">{payment.other.fullname}</b><small>{dayAndTime(payment.createdAt)}, {MODES[payment.mode]}</small></div>
        </div>
      ) : <p className="text-center">{verb} {payment.other.fullname}</p>}
      <strong className="big">{rupees(payment.amount)}</strong>
      {!wide && <p className="text-center"><small>{dayAndTime(payment.createdAt)}, {MODES[payment.mode]}</small></p>}
      {body}
      {!open && payment.note && <KeyValue label="Note">{payment.note}</KeyValue>}
    </Glass>
  );
}
