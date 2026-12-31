import { useState } from "react";
import { MessageCircleQuestion, ScanSearch, Undo2 } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Avatar, KeyValue, Loading, Meters, Ring } from "@/components/glass/Bits";
import { Logo } from "@/components/glass/Coin";
import { Glass } from "@/components/glass/Glass";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/useAction";
import { useWide } from "@/hooks/useWide";
import { cn } from "@/lib/utils";
import { loadSession } from "@/redux/authSlice";
import api from "@/utils/api";
import { INSTANT_AT, RECEIVER_AT } from "@/utils/constant";
import { rupees } from "@/utils/format";

const steps = [
  [ScanSearch, "We spot slips before they happen", "An extra zero, the same payment twice, or a name that looks like someone else's. We ask before the money leaves."],
  [Undo2, "You have 7 days to undo", "If your payments show it was a mistake, the money comes back at once."],
  [MessageCircleQuestion, "Both sides are heard", "Otherwise we ask the person you paid. If you don't agree, our team looks at both sides."],
];

// The same shape as the server's score, with the evidence chosen by hand.
const trialScore = ({ hours, proof, amount }) => {
  const size = Math.min(1, Math.max(0, 1 - Math.log(Math.max(1, amount / 500)) / Math.log(200)));
  const part = (key, label, value, outOf) => ({ key, label, points: Math.round(value * outOf), outOf });
  const parts = [part("speed", "How soon you noticed", 0.5 ** (hours / 36), 30), part("evidence", "What your payments show", proof, 35), part("record", "Your undo record", 1, 20), part("amount", "Size of the payment", size, 15)];
  const score = parts.reduce((sum, p) => sum + p.points, 0);
  const instant = score >= INSTANT_AT && proof >= 0.5 && hours <= 24 && amount <= 10000;
  return { parts, score, next: instant ? "Instant refund" : score >= RECEIVER_AT ? "We ask the other person" : "Our team decides" };
};

const proofs = [[1, "You usually pay a similar name"], [0.9, "First payment to them"], [0.1, "You pay them often"]];

function TryScore() {
  const [trial, setTrial] = useState({ hours: 1, proof: 1, amount: 2000 });
  const { parts, score, next } = trialScore(trial);
  const set = (key) => (e) => setTrial({ ...trial, [key]: Number(e.target.value) });
  const { hours } = trial;
  return (
    <Glass inner="grid gap-8 p-6 min-[1080px]:grid-cols-[1fr_340px] min-[1080px]:gap-14 min-[1080px]:p-10">
      <div className="grid content-start gap-4">
        <fieldset>
          <legend className="mb-2">What do your payments show?</legend>
          <div className="flex flex-wrap gap-2">
            {proofs.map(([value, label]) => <Button key={value} variant="chip" className="!h-auto !whitespace-normal !text-left" aria-pressed={trial.proof === value} onClick={() => setTrial({ ...trial, proof: value })}>{label}</Button>)}
          </div>
        </fieldset>
        <label><span className="flex justify-between"><span>You notice after</span><b>{hours < 24 ? `${hours} hour${hours === 1 ? "" : "s"}` : `${Math.floor(hours / 24)} day${hours < 48 ? "" : "s"}`}</b></span><input type="range" min="1" max="168" value={hours} onChange={set("hours")} /></label>
        <label><span className="flex justify-between"><span>You sent</span><b>{rupees(trial.amount * 100)}</b></span><input type="range" min="500" max="100000" step="500" value={trial.amount} onChange={set("amount")} /></label>
      </div>
      <div>
        <div className="mb-4 flex items-end justify-between" aria-live="polite"><h3 className="text-lg">{next}</h3><p><b className="text-3xl">{score}</b><small> of 100</small></p></div>
        <Meters parts={parts} />
      </div>
    </Glass>
  );
}

export default function Welcome() {
  const wide = useWide();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const status = useSelector((state) => state.auth.status);
  const [run, busy] = useAction();
  if (status === "loading") return <Loading />;
  if (status === "user") return <Navigate to="/home" replace />;

  const demo = () =>
    run(async () => {
      await api.post("/user/demo");
      await dispatch(loadSession());
      navigate("/home");
    });

  const words = (
    <>
      <h1 tabIndex={-1} className={wide ? "!text-[104px] !tracking-[-.05em]" : "!text-[44px]"}>Pay befikar.</h1>
      <p className={cn("text-balance text-mut", wide ? "my-7 max-w-[30ch] text-[21px]" : "mb-6 mt-2.5 text-[17px]")}>Sent it to the wrong person, or sent too much? Payfikar has your back.</p>
      <div className={wide ? "flex gap-3" : "grid gap-2.5"}>
        <Button disabled={busy} onClick={demo}>{busy ? "Setting up…" : "Try the demo"}</Button>
        <Button variant="glass" asChild><Link to="/signup">Create account</Link></Button>
      </div>
    </>
  );
  const heading = "mb-5 text-[30px] !leading-tight !tracking-tight min-[1080px]:text-[42px]";

  return (
    <div className="page bare welcome">
      <i className="coin-at" />
      {wide ? (
        <>
          <header className="absolute inset-x-11 top-6 flex items-center justify-between"><Logo /><Button variant="glass" className="!min-h-[46px]" asChild><Link to="/login">Sign in</Link></Button></header>
          <div className="grid min-h-[560px] grid-cols-[1.1fr_400px] items-center gap-16">
            <div>{words}</div>
            <Glass morph="main" inner="p-7">
              <div className="mb-2 flex items-center gap-3"><Avatar person={{ fullname: "Priya Shah" }} /><div><b className="block">Priya Shah</b><small>12 minutes ago</small></div></div>
              <strong className="big">₹1,800</strong>
              <Ring part={0.99}><b>7 days</b><small>left to undo</small></Ring>
              <KeyValue label="You often pay">Priya Sharma</KeyValue>
              <KeyValue label="If you undo now" className="text-good">Instant refund</KeyValue>
            </Glass>
          </div>
        </>
      ) : (
        <>
          <header className="flex items-center justify-between"><Logo /><Link to="/login" className="link">Sign in</Link></header>
          <Glass morph="main" className="hi" inner="px-6 pb-6 pt-11 text-center">{words}</Glass>
        </>
      )}
      <section className="mt-16">
        <h2 className={heading}>What happens when you slip up</h2>
        <div className="grid gap-4 min-[1080px]:grid-cols-3 min-[1080px]:gap-6">
          {steps.map(([Icon, title, text]) => <Glass key={title} inner="p-6"><Icon size={28} className="mb-4" aria-hidden="true" /><h3>{title}</h3><p className="mt-1.5 text-mut">{text}</p></Glass>)}
        </div>
      </section>
      <section className="mt-16">
        <h2 className={heading}>See how an undo is decided</h2>
        <TryScore />
      </section>
      <footer className="mt-14 flex flex-wrap items-center justify-between gap-x-6 text-sm text-mut"><p>Payfikar is a portfolio project. It uses play money only.</p><Link to="/team/login" className="link">Team sign in</Link></footer>
    </div>
  );
}
