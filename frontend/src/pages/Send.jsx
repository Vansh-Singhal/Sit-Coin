import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Delete } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { Avatar, PhoneHeader } from "@/components/glass/Bits";
import { Glass, Segmented } from "@/components/glass/Glass";
import PersonPicker from "@/components/payments/PersonPicker";
import SlipCheck from "@/components/payments/SlipCheck";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { useWide } from "@/hooks/useWide";
import { cn } from "@/lib/utils";
import { refresh } from "@/redux/authSlice";
import { putTransaction } from "@/redux/paymentSlice";
import { flipCoin } from "@/redux/uiSlice";
import api, { errorText } from "@/utils/api";
import { cleanAmount, firstName, maskPhone, rupees, spacedAccount, toPaise, withCommas } from "@/utils/format";

const Scanner = lazy(() => import("@/components/payments/Scanner"));
const MODES = [["contact", "Contact"], ["qr", "QR"], ["bank", "Bank"]];

const amountWidth = (text) => `${Math.max(0.7, [...(text || "0")].reduce((w, c) => w + (/[,.]/.test(c) ? 0.27 : 0.625), 0.06))}em`;

function AmountInput({ value, onChange, keypad, onEnter, readOnly }) {
  const shown = withCommas(value);
  return (
    <label className="money mt-2">
      <span className="sr-only">Amount in rupees</span>₹
      <input style={{ width: amountWidth(shown) }} value={shown} readOnly={readOnly} inputMode={keypad ? "none" : "decimal"} autoComplete="off" placeholder="0" onChange={(e) => onChange(cleanAmount(e.target.value))} onKeyDown={(e) => e.key === "Enter" && onEnter()} />
    </label>
  );
}

const Keypad = ({ value, onChange }) => (
  <div className="keys my-3">
    {[..."123456789.0"].map((k) => <button key={k} type="button" onClick={() => onChange(cleanAmount(k === "." && value.includes(".") ? value : value + k))}>{k}</button>)}
    <button type="button" aria-label="Delete" onClick={() => onChange(value.slice(0, -1))}><Delete size={22} /></button>
  </div>
);

// Pays by account number: typed in, or read from a QR code.
function AccountField({ account, onChange, person, searching }) {
  const digits = account.replace(/\D/g, "");
  const hint = person ? person.fullname : digits.length < 12 ? (digits ? `${12 - digits.length} more digits` : "Ask them for the 12-digit number on their profile") : searching ? "Looking…" : "No account has this number";
  return (
    <>
      <Field className="mt-3" label="Account number" inputMode="numeric" autoComplete="off" value={spacedAccount(digits)} placeholder="5010 0000 0000" onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 12))} />
      <p className={cn("mt-1.5 px-2 text-sm", person ? "font-semibold" : "text-mut")} role="status">{hint}</p>
    </>
  );
}

export default function Send() {
  const wide = useWide();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [params] = useSearchParams();
  const user = useSelector((state) => state.auth.user);
  const { people, requests, transactions } = useSelector((state) => state.payments);

  const request = useMemo(() => requests.find((r) => r.id === params.get("request") && r.status === "open"), [requests, params]);
  const [asked] = useState(request);
  const linked = params.get("to") && [...people, ...transactions.map((t) => t.other)].find((p) => p.id === params.get("to").split(",")[0]);
  const find = params.get("find") ?? "";

  const [mode, setMode] = useState(params.get("mode") === "qr" ? "qr" : find.length === 12 ? "bank" : "contact");
  const [person, setPerson] = useState(asked?.other ?? linked ?? (find || params.get("mode") ? null : people[0]) ?? null);
  const [picking, setPicking] = useState(!person);
  const [account, setAccount] = useState(find.length === 12 ? find : "");
  const [searching, setSearching] = useState(false);
  const [amount, setAmount] = useState(asked ? String(asked.amount / 100) : cleanAmount(params.get("amount") ?? ""));
  const [note, setNote] = useState(asked?.note ?? params.get("note") ?? "");
  const [warnings, setWarnings] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [scanned, setScanned] = useState(false);
  // One key per payment, kept across retries, so a retry after a lost reply can't pay twice.
  const key = useRef(null);

  const paise = toPaise(amount);
  useEffect(() => { key.current = crypto.randomUUID(); setError(""); }, [paise, person?.id]);

  useEffect(() => {
    if (mode === "contact" || asked) return;
    setPerson(null);
    if (account.length !== 12) return;
    let current = true;
    setSearching(true);
    api.get("/user/find", { params: { q: account } })
      .then(({ data }) => { if (current) { setPerson(data.person); if (!data.person) setScanned(false); } })
      .catch((err) => current && toast.error(errorText(err)))
      .finally(() => current && setSearching(false));
    return () => { current = false; };
  }, [account, mode, asked]);

  const changeMode = (next) => {
    setMode(next);
    setAccount("");
    setScanned(false);
    setPicking(next === "contact" && !people.length);
    if (next === "contact") setPerson(people[0] ?? null);
  };

  const submit = async (confirmed = false, receiver = person) => {
    const problem = !receiver ? "Choose who to pay first" : !paise ? "Enter an amount first" : paise > user.balance ? `That's more than your ${rupees(user.balance)} balance` : "";
    if (problem) return setError(problem);
    setBusy(true);
    try {
      const { data } = await api.post("/transaction/create", { receiver: receiver.id, amount: paise, note, mode, clientKey: key.current, confirmed, request: asked?.id });
      setWarnings(null);
      dispatch(putTransaction(data.transaction));
      dispatch(refresh(true)).catch(() => {});
      if (data.transaction.status === "completed") {
        dispatch(flipCoin());
        toast.success(`${rupees(paise)} sent to ${firstName(receiver)}`);
      }
      navigate(wide ? `/home?payment=${data.transaction.id}` : `/payments/${data.transaction.id}`, { replace: true });
    } catch (err) {
      if (err.response?.data?.warnings) setWarnings(err.response.data.warnings);
      else { setWarnings(null); setError(errorText(err)); }
    } finally {
      setBusy(false);
    }
  };

  const known = people.find((p) => p.id === person?.id && p.times > 2);
  const suggestions = [...new Set([known?.usual, 10000, 50000, 100000].filter(Boolean))].slice(0, 3);
  const showAmount = person && (asked || mode === "bank" || (mode === "qr" ? scanned : !picking));
  const tooMuch = paise > user.balance;

  const picked = person && (
    <div className="box mb-1 mt-3 !min-h-[58px] !rounded-[29px] !pl-2">
      <Avatar person={person} />
      <span className="min-w-0 flex-1"><b className="block truncate">{person.fullname}</b><small>{asked ? "Asked you for this" : mode === "contact" ? maskPhone(person.contact) : "From their account number"}</small></span>
    </div>
  );

  const form = (
    <Glass morph="main" className="form" inner="px-[18px] pb-[18px] pt-9 min-[1080px]:mx-auto min-[1080px]:max-w-[600px] min-[1080px]:px-10 min-[1080px]:pb-9 min-[1080px]:pt-[70px]">
      {!asked && <Segmented name="How to pay" options={MODES} value={mode} onChange={changeMode} />}
      {asked && picked}
      {!asked && mode === "contact" && (
        <>
          {person && (
            <button type="button" className="box mb-1 mt-3 !min-h-[58px] !rounded-[29px] !pl-2 text-left" aria-expanded={picking} onClick={() => setPicking(!picking)}>
              <Avatar person={person} />
              <span className="min-w-0 flex-1"><b className="block truncate">{person.fullname}</b><small>{maskPhone(person.contact)}</small></span>
              <ChevronDown size={19} className={cn("transition-transform", picking && "rotate-180")} />
            </button>
          )}
          {picking && <PersonPicker chosen={person ? [person] : []} initial={person ? "" : find} onPick={(p) => { setPerson(p); setPicking(false); }} />}
        </>
      )}
      {!asked && mode === "qr" && (scanned && person ? picked : (
        <Suspense fallback={<p className="py-16 text-center text-mut">Opening the camera…</p>}>
          <Scanner onFound={(code) => { setScanned(true); setAccount(code.account); if (code.amount) setAmount(cleanAmount(code.amount)); }} />
        </Suspense>
      ))}
      {!asked && mode === "bank" && <AccountField account={account} onChange={setAccount} person={person} searching={searching} />}
      {showAmount && (
        <>
          <AmountInput value={amount} onChange={setAmount} keypad={!wide} onEnter={() => submit()} readOnly={Boolean(asked)} />
          <p className="text-center" aria-live="polite">
            {error || tooMuch ? <b className="text-bad">{error || `That's more than your ${rupees(user.balance)} balance`}</b> : <small>Leaves {rupees(user.balance - paise)} in your balance</small>}
          </p>
          {!asked && (
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {suggestions.map((s, i) => <Button key={s} variant="chip" aria-pressed={paise === s} onClick={() => setAmount(String(s / 100))}>{known?.usual && i === 0 ? "Usual " : ""}{rupees(s)}</Button>)}
            </div>
          )}
          <input className="box mt-3" aria-label="Note" maxLength={80} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note (optional)" />
        </>
      )}
      {showAmount && wide && <Button wide className="mt-5" disabled={busy} onClick={() => submit()}>{paise ? `Pay ${rupees(paise)}` : "Enter an amount"}</Button>}
    </Glass>
  );

  return (
    <div className="page bare send">
      {wide ? <h1 className="sr-only" tabIndex={-1}>Send money</h1> : <><i className="coin-at" /><PhoneHeader title="Send money" /></>}
      {wide ? (
        <div className="cols">
          <div className="left"><i className="coin-at" />{form}</div>
          <Glass inner="p-6">
            <h2 className="mb-2">Before it leaves</h2>
            <p className="text-mut">We look for an extra zero, a repeated payment or a similar name. If something seems off, we ask first and hold the money for 60 seconds.</p>
            <h2 className="mb-2 mt-6">After it arrives</h2>
            <p className="text-mut">You have 7 days to take it back. The sooner you notice, the more likely it is to be instant.</p>
          </Glass>
        </div>
      ) : (
        <>
          {form}
          {showAmount && <>{!asked && <Keypad value={amount} onChange={setAmount} />}<Button wide className={asked ? "mt-4" : ""} disabled={busy} onClick={() => submit()}>{paise ? `Pay ${rupees(paise)}` : "Enter an amount"}</Button></>}
        </>
      )}
      <SlipCheck
        warnings={warnings} person={person} amount={paise} busy={busy}
        onClose={() => setWarnings(null)}
        onSend={() => submit(true)}
        onSwitch={(other) => { setWarnings(null); setMode("contact"); setPerson(people.find((p) => p.id === other.id)); }}
      />
    </div>
  );
}
