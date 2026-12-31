import { Download, Search } from "lucide-react";
import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { Glass } from "@/components/glass/Glass";
import PaymentList from "@/components/payments/PaymentList";
import WithSidePanel from "@/components/payments/WithSidePanel";
import { Button } from "@/components/ui/button";
import { useWide } from "@/hooks/useWide";
import { MODES } from "@/utils/constant";
import { day } from "@/utils/format";
import { toCsv } from "@/utils/payment";

const filters = {
  All: () => true,
  Sent: (p) => p.out && ["completed", "held"].includes(p.status),
  Received: (p) => !p.out && p.status === "completed",
  Refunded: (p) => p.status === "reversed",
  "Did not go": (p) => ["failed", "cancelled"].includes(p.status),
};

const download = (payments) => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\ufeff", toCsv(payments, MODES)], { type: "text/csv" }));
  link.download = "payfikar-payments.csv";
  link.click();
  URL.revokeObjectURL(link.href);
};

export default function History() {
  const wide = useWide();
  const [params, setParams] = useSearchParams();
  const transactions = useSelector((state) => state.payments.transactions);
  const q = params.get("q") ?? "";
  const filter = filters[params.get("show")] ? params.get("show") : "All";
  const set = (name, value) => setParams((p) => { if (value) p.set(name, value); else p.delete(name); return p; }, { replace: true });

  const words = q.toLowerCase().replace(/[₹,]/g, "").split(/\s+/).filter(Boolean);
  const list = transactions.filter(filters[filter]).filter((p) => {
    const text = `${p.other.fullname} ${p.amount / 100} ${p.note} ${MODES[p.mode]} ${day(p.createdAt)}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });

  const content = (selected) => (
    <>
      <header className="flex min-h-[46px] items-center justify-between min-[1080px]:px-3">
        <h1 tabIndex={-1}>History</h1>
        <Button variant={wide ? "chip" : "round"} disabled={!list.length} aria-label="Download as a spreadsheet" onClick={() => download(list)}><Download size={18} />{wide && "Download"}</Button>
      </header>
      {!wide && <label className="box mt-3"><Search size={18} aria-hidden="true" /><span className="sr-only">Search payments</span><input value={q} onChange={(e) => set("q", e.target.value)} placeholder="Name, amount or note" /></label>}
      <div className="strip mt-3 min-[1080px]:!mx-0 min-[1080px]:!px-1">
        {Object.keys(filters).map((f) => <Button key={f} variant="chip" aria-pressed={f === filter} onClick={() => set("show", f === "All" ? "" : f)}>{f}</Button>)}
      </div>
      <PaymentList payments={list} selected={selected} empty={transactions.length ? "No payments match. Try another name or filter." : "Your payments will show here."} />
    </>
  );

  return (
    <div className="page">
      <WithSidePanel first={list[0]}>{(selected) => (wide ? <Glass className="plain" inner="px-4 pb-4 pt-5">{content(selected)}</Glass> : content(selected))}</WithSidePanel>
    </div>
  );
}
