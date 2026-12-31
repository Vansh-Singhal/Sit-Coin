import { useEffect, useRef, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { initials, rupees } from "@/utils/format";

export const Avatar = ({ person, className }) =>
  person.photo ? <img className={cn("av", className)} src={person.photo} alt="" /> : <span className={cn("av", className)} aria-hidden="true">{initials(person.fullname)}</span>;

const arc = { fill: "none", strokeLinecap: "round" };

// part runs from 0 to 1.
export const Ring = ({ part, children }) => (
  <div className="relative mx-auto my-4 w-[172px]">
    <svg viewBox="0 0 180 180" className="w-full overflow-visible" aria-hidden="true">
      <circle cx="90" cy="90" r="78" stroke="var(--track)" strokeWidth="11" {...arc} />
      <circle className="ring-v" cx="90" cy="90" r="78" stroke="var(--ring)" strokeWidth="11" pathLength="100" strokeDasharray={`${part * 100} 100`} opacity={part > 0 ? 1 : 0} transform="rotate(-90 90 90)" {...arc} />
    </svg>
    <div className="absolute inset-0 grid place-content-center justify-items-center text-center [&>b]:text-[27px] [&>b]:leading-tight">{children}</div>
  </div>
);

export const MiniRing = ({ part }) => (
  <svg viewBox="0 0 36 36" className="w-[22px] flex-none" aria-hidden="true">
    <circle cx="18" cy="18" r="14" stroke="var(--track)" strokeWidth="5" {...arc} />
    <circle cx="18" cy="18" r="14" stroke="var(--ring)" strokeWidth="5" pathLength="100" strokeDasharray={`${part * 100} 100`} transform="rotate(-90 18 18)" {...arc} />
  </svg>
);

export const Meters = ({ parts }) => (
  <ul className="grid gap-3">
    {parts.map((p) => (
      <li key={p.key}>
        <p className="mb-1 flex justify-between text-sm"><span>{p.label}</span><b>{p.points} of {p.outOf}</b></p>
        <div className="meter"><i style={{ width: `${(p.points / p.outOf) * 100}%` }} /></div>
        {p.why && <small className="mt-1 block">{p.why}</small>}
      </li>
    ))}
  </ul>
);

export const KeyValue = ({ label, children, className }) => <div className="kv"><span>{label}</span><b className={className}>{children}</b></div>;

export const Empty = ({ children }) => <p className="px-4 py-7 text-center text-mut">{children}</p>;

export const Loading = () => <p className="grid min-h-[60dvh] place-items-center text-mut" role="status">Loading…</p>;

// Counts to the new amount when it changes.
export function Balance({ paise, hidden }) {
  const [shown, setShown] = useState(paise);
  const from = useRef(paise);
  useEffect(() => {
    const start = from.current;
    from.current = paise;
    if (start === paise || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(paise);
      return;
    }
    let frame;
    const begin = performance.now();
    const tick = (now) => {
      const k = Math.min(1, (now - begin) / 900);
      setShown(k < 1 ? Math.round((start + (paise - start) * (1 - (1 - k) ** 3)) / 100) * 100 : paise);
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [paise]);
  return <strong>{hidden ? "₹ • • • •" : rupees(shown)}</strong>;
}

export function PhoneHeader({ title, back = "/home", right }) {
  const navigate = useNavigate();
  return (
    <header className="flex min-h-[46px] items-center justify-between gap-3">
      <Button variant="round" aria-label="Back" onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate(back))}><ChevronLeft size={22} /></Button>
      <h1 className="flex-1 text-center !text-lg !tracking-normal" tabIndex={-1}>{title}</h1>
      {right ?? <span className="w-[46px]" />}
    </header>
  );
}
