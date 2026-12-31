import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { Avatar, Empty, KeyValue, Loading, Meters, PhoneHeader } from "@/components/glass/Bits";
import { Glass, Row } from "@/components/glass/Glass";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { useAction } from "@/hooks/useAction";
import { useTeamData } from "@/hooks/useTeamData";
import { useWide } from "@/hooks/useWide";
import { cn } from "@/lib/utils";
import api from "@/utils/api";
import { MODES, reasonLabel } from "@/utils/constant";
import { dayAndTime, firstName, rupees, timeLeft } from "@/utils/format";

const statusTag = (r) => ({ asked: ["Waiting for reply", ""], review: [`Score ${r.score}`, ""], refunded: [r.decidedBy === "score" ? "Instant" : "Refunded", "text-good"], refused: ["Refused", "text-bad"], withdrawn: ["Withdrawn", ""] })[r.status];
const decidedBy = { score: "The score", receiver: "The receiver", no_reply: "No reply in time", team: "The team" };

function RequestDetail({ request: r, onDecided }) {
  const wide = useWide();
  const [note, setNote] = useState("");
  const [run, busy] = useAction();
  const [from, to] = [firstName(r.sender), firstName(r.receiver)];
  const decide = (decision) =>
    run(async () => {
      const { data } = await api.post(`/admin/reversals/${r.id}/decide`, { decision, note });
      toast.success(data.message);
      await onDecided();
    });
  return (
    <Glass morph={wide ? undefined : `request-${r.id}`} inner="p-6">
      <div className="flex items-center gap-3"><Avatar person={r.sender} /><div className="min-w-0"><b className="block truncate">{r.sender.fullname}</b><small>paid {r.receiver.fullname} on {dayAndTime(r.payment.createdAt)}</small></div></div>
      <strong className="big my-2">{rupees(r.amount)}</strong>
      <h3 className="mt-3">{from} says: {reasonLabel(r.reason).toLowerCase()}</h3>
      <p className="mb-3 text-mut">{r.note || "No message"}</p>
      <h3>{to} says: {r.reply ? (r.reply.answer === "keep" ? "it was meant for me" : "I'll return it") : "nothing yet"}</h3>
      <p className="mb-4 text-mut">{r.reply?.note || (r.status === "asked" ? `${timeLeft(r.respondBy)} left to reply` : "No message")}</p>
      <div className="mb-3 flex items-end justify-between"><h3>Undo score</h3><p><b className="text-2xl">{r.score}</b><small> of 100</small></p></div>
      <Meters parts={r.parts.map((p) => ({ ...p, label: p.label.replace(/\byour\b/i, "their").replace(/^t/, "T"), why: p.why.replace(/\bYou\b/, from).replace(/\byou\b/g, from).replace(/\byour\b/g, "their") }))} />
      <div className="mt-4">
        <KeyValue label="Paid by">{MODES[r.payment.mode]}</KeyValue>
        {r.payment.note && <KeyValue label="Payment note">{r.payment.note}</KeyValue>}
        {r.held > 0 && <KeyValue label="On hold">{rupees(r.held)}</KeyValue>}
        {r.decidedBy && <KeyValue label="Decided by">{decidedBy[r.decidedBy]}</KeyValue>}
        {r.status === "refunded" && <KeyValue label="Returned">{rupees(r.refunded)}</KeyValue>}
        {r.teamNote && <KeyValue label="Team note">{r.teamNote}</KeyValue>}
      </div>
      {r.status === "review" && (
        <div className="mt-3 grid gap-2.5">
          {r.available < r.amount && <p className="rounded-2xl bg-track px-4 py-3">{to} has {rupees(r.available)} left of this {rupees(r.amount)}, so that is the most we can return.</p>}
          <Field as="textarea" rows={2} maxLength={200} label="Why? Both sides will see this" value={note} onChange={(e) => setNote(e.target.value)} />
          <Button wide disabled={busy || !note.trim() || !r.available} onClick={() => decide("refund")}>Refund {rupees(r.available)}</Button>
          <Button wide variant="glass" disabled={busy || !note.trim()} onClick={() => decide("refuse")}>Refuse</Button>
        </div>
      )}
    </Glass>
  );
}

export default function Requests() {
  const wide = useWide();
  const navigate = useNavigate();
  const { id } = useParams();
  const [list, reload] = useTeamData("reversals", "reversals");
  if (!list) return <Loading />;

  const groups = [["Waiting for you", list.filter((r) => r.status === "review"), "All caught up."], ["Waiting for the receiver", list.filter((r) => r.status === "asked")], ["Settled", list.filter((r) => !["review", "asked"].includes(r.status))]];
  const chosen = list.find((r) => r.id === id);
  if (!wide && id) {
    return <div className="page bare"><PhoneHeader title="Request" back="/team" /><div className="mt-4">{chosen ? <RequestDetail request={chosen} onDecided={reload} /> : <Empty>We couldn&apos;t find this request.</Empty>}</div></div>;
  }
  const shown = chosen ?? groups.flatMap((g) => g[1])[0];

  const row = (r) => {
    const [text, tone] = statusTag(r);
    return (
      <Row key={r.id} morph={wide ? undefined : `request-${r.id}`} aria-current={wide && r.id === shown?.id ? "true" : undefined} onClick={() => navigate(`/team/requests/${r.id}`, { replace: wide })}>
        <Avatar person={r.sender} />
        <span className="n"><b>{r.sender.fullname}</b><small>{reasonLabel(r.reason)}, to {r.receiver.fullname}</small></span>
        <span className={cn("tag", tone)}>{text}</span>
        <span className="min-w-[72px] text-right font-semibold">{rupees(r.amount)}</span>
      </Row>
    );
  };
  const content = (
    <>
      <h1 className="flex min-h-[46px] items-center min-[1080px]:px-3" tabIndex={-1}>Refund requests</h1>
      {groups.map(([title, items, empty]) => (items.length || empty) && (
        <section key={title} className="mt-4">
          <h2 className="mb-2 flex justify-between px-1 min-[1080px]:px-3">{title}<span className="tag">{items.length}</span></h2>
          {items.length ? <div className="grid gap-2">{items.map(row)}</div> : <Empty>{empty}</Empty>}
        </section>
      ))}
    </>
  );
  if (!wide) return <div className="page">{content}</div>;
  return <div className="page"><div className="cols"><Glass className="plain" inner="px-4 pb-4 pt-5">{content}</Glass>{shown && <RequestDetail key={shown.id} request={shown} onDecided={reload} />}</div></div>;
}
