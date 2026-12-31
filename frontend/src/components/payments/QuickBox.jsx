import { useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { firstName, rupees } from "@/utils/format";
import { parseCommand } from "@/utils/parseCommand";

const verbs = { send: "Send", ask: "Ask for", split: "Split" };

// Reads a sentence like "500 to Kabir for football" and opens the right form, filled in.
export default function QuickBox() {
  const [text, setText] = useState("");
  const people = useSelector((state) => state.payments.people);
  const navigate = useNavigate();
  const plan = parseCommand(text, people);
  // An example that works as typed: someone whose first name is not shared.
  const someone = people.find((p) => people.filter((o) => firstName(o) === firstName(p)).length === 1);
  const example = someone ? `500 to ${firstName(someone)} for dinner` : "250 to 98765 43210";

  const open = (chosen = plan?.people ?? []) => {
    if (!plan) return;
    const params = new URLSearchParams();
    if (plan.amount) params.set("amount", plan.amount / 100);
    if (plan.note) params.set("note", plan.note);
    if (chosen.length) params.set("to", chosen.map((p) => p.id).join(","));
    if (plan.number) params.set("find", plan.number);
    if (plan.kind === "split") params.set("split", "1");
    navigate(`/${plan.kind === "send" ? "send" : "ask"}?${params}`);
  };

  const useful = plan && (plan.amount || plan.people.length || plan.number);
  const who = plan?.people.map(firstName).join(", ") || plan?.number;
  const joiner = { send: "to", ask: "from", split: "with" }[plan?.kind];

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (useful && !plan.unclear) open(); }}>
      <label className="box">
        <Sparkles size={18} className="flex-none" aria-hidden="true" />
        <span className="sr-only">Type a payment the way you would say it</span>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={`Try “${example}”`} autoComplete="off" enterKeyHint="go" />
      </label>
      <div aria-live="polite">
        {plan?.unclear ? (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="px-1 text-sm">Which one?</span>
            {plan.unclear.map((p) => <Button key={p.id} variant="chip" onClick={() => open([...plan.people, p])}>{p.fullname}</Button>)}
          </div>
        ) : useful ? (
          <Button type="submit" variant="glass" wide className="mt-2 !justify-between">
            <span className="truncate">{verbs[plan.kind]} {plan.amount ? rupees(plan.amount) : "money"}{who ? ` ${joiner} ${who}` : ""}{plan.note ? ` for ${plan.note}` : ""}</span>
            <ArrowRight size={19} />
          </Button>
        ) : text.trim().length > 3 && <p className="px-2 pt-2 text-sm text-mut">Add an amount and a name, like “{example}”.</p>}
      </div>
    </form>
  );
}
