import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { Avatar, Empty, PhoneHeader } from "@/components/glass/Bits";
import { Glass } from "@/components/glass/Glass";
import PersonPicker from "@/components/payments/PersonPicker";
import { Button } from "@/components/ui/button";
import { Field, Switch } from "@/components/ui/field";
import { useAction } from "@/hooks/useAction";
import { useWide } from "@/hooks/useWide";
import { refresh } from "@/redux/authSlice";
import api from "@/utils/api";
import { cleanAmount, day, firstName, rupees, toPaise, withCommas } from "@/utils/format";

const statusText = { open: "Waiting", paid: "Paid", declined: "Declined", cancelled: "Cancelled" };

function Asked() {
  const requests = useSelector((state) => state.payments.requests).filter((r) => r.mine);
  const dispatch = useDispatch();
  const [run, busy] = useAction();
  const cancel = (r) =>
    run(async () => {
      await api.post(`/request/${r.id}/cancel`);
      toast.success("Request cancelled");
      await dispatch(refresh(true));
    });
  return (
    <Glass inner="px-5 py-5">
      <h2>You asked for</h2>
      {!requests.length && <Empty>Requests you send will show here.</Empty>}
      <ul className="mt-2">
        {requests.slice(0, 12).map((r) => (
          <li key={r.id} className="set">
            <span className="flex min-w-0 items-center gap-3"><Avatar person={r.other} /><span className="min-w-0"><b className="block truncate">{rupees(r.amount)} from {firstName(r.other)}</b><small className="truncate">{day(r.createdAt)}{r.note && `, ${r.note}`}</small></span></span>
            {r.status === "open" ? <Button variant="chip" disabled={busy} onClick={() => cancel(r)}>Cancel</Button> : <span className={`tag ${r.status === "paid" ? "text-good" : ""}`}>{statusText[r.status]}</span>}
          </li>
        ))}
      </ul>
    </Glass>
  );
}

export default function Ask() {
  const wide = useWide();
  const dispatch = useDispatch();
  const [params] = useSearchParams();
  const people = useSelector((state) => state.payments.people);
  const [chosen, setChosen] = useState(() => (params.get("to") ?? "").split(",").map((id) => people.find((p) => p.id === id)).filter(Boolean));
  const [amount, setAmount] = useState(cleanAmount(params.get("amount") ?? ""));
  const [note, setNote] = useState(params.get("note") ?? "");
  const [split, setSplit] = useState(params.has("split"));
  const [run, busy] = useAction();

  const paise = toPaise(amount);
  const each = split ? Math.floor(paise / (chosen.length + 1)) : paise;
  const toggle = (p) => setChosen((list) => (list.some((c) => c.id === p.id) ? list.filter((c) => c.id !== p.id) : [...list, p]));

  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      const { data } = await api.post("/request/create", { people: chosen.map((p) => p.id), amount: paise, note, split });
      toast.success(data.message);
      setChosen([]);
      setAmount("");
      setNote("");
      await dispatch(refresh(true));
    });
  };

  const form = (
    <Glass morph="main" inner="p-5 min-[1080px]:p-8">
      <h2>Who owes you?</h2>
      <PersonPicker chosen={chosen} onPick={toggle} initial={params.get("find") ?? ""} />
      <form className="mt-4 grid gap-3" onSubmit={submit}>
        <Field label={split ? "Total bill in rupees" : "Amount in rupees"} inputMode="decimal" autoComplete="off" placeholder="0" value={withCommas(amount)} onChange={(e) => setAmount(cleanAmount(e.target.value))} />
        <Field label="Note (optional)" maxLength={80} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Dinner, cab, rent" />
        <div className="set !border-0"><div><b>Split it equally</b><small>Counts you as one of the group</small></div><Switch checked={split} onChange={setSplit} label="Split it equally" /></div>
        {chosen.length > 0 && each > 0 && (
          <p className="rounded-2xl bg-track px-4 py-3 text-center" aria-live="polite">
            {rupees(each)} {chosen.length > 1 ? `each from ${chosen.map(firstName).join(", ")}` : `from ${firstName(chosen[0])}`}{split && `. Your share is ${rupees(paise - each * chosen.length)}`}
          </p>
        )}
        <Button type="submit" wide disabled={busy || !chosen.length || !each}>{!chosen.length ? "Choose who to ask" : !each ? "Enter an amount" : chosen.length > 1 ? `Ask ${chosen.length} people` : `Ask ${firstName(chosen[0])}`}</Button>
      </form>
    </Glass>
  );

  return (
    <div className="page bare">
      {!wide && <PhoneHeader title="Ask for money" />}
      {wide && <h1 className="mb-5" tabIndex={-1}>Ask for money</h1>}
      <div className={wide ? "cols" : "mt-4 grid gap-4"}>{form}<Asked /></div>
    </div>
  );
}
