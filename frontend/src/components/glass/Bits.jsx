import { useEffect, useRef, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { initials, rupees } from "@/utils/format";

export const Avatar = ({ person, className }) =>
  person.photo ? <img className={cn("av", className)} src={person.photo} alt="" /> : <span className={cn("av", className)} aria-hidden="true">{initials(person.fullname)}</span>;

const circle = { cx: 18, cy: 18, r: 16, fill: "none", pathLength: 70, transform: "rotate(-90 18 18)" };

// Seven parts, one for each day left to undo. Without days it is one line, and part runs from 0 to 1.
const Track = ({ part, days, width, gap }) => {
  const dashes = (count) => Array.from({ length: count }, (_, i) => `${10 - gap} ${i === count - 1 ? 70 : gap}`).join(" ");
  // Half a gap, so a gap sits at the top.
  const shift = days ? -gap / 2 : 0;
  return (
    <>
      <circle {...circle} stroke="var(--track)" strokeWidth={width} strokeDasharray={days ? `${10 - gap} ${gap}` : undefined} strokeDashoffset={shift} />
      <circle {...circle} className="ring-v" stroke="var(--ring)" strokeWidth={width} strokeDasharray={days ? dashes(days) : part < 1 ? `${part * 70} 70` : undefined} strokeDashoffset={shift} opacity={days || part > 0 ? 1 : 0} />
    </>
  );
};

export const Ring = ({ part, days, children }) => (
  <div className="relative mx-auto my-5 w-44">
    <svg viewBox="0 0 36 36" className="w-full overflow-visible" aria-hidden="true"><Track part={part} days={days} width={2} gap={1.5} /></svg>
    <div className="absolute inset-0 grid place-content-center justify-items-center text-center [&>b]:text-2xl">{children}</div>
  </div>
);

export const MiniRing = ({ days }) => <svg viewBox="0 0 36 36" className="w-5 flex-none overflow-visible" aria-hidden="true"><Track days={days} width={5} gap={3.5} /></svg>;

export const Meters = ({ parts }) => (
  <ul className="grid gap-3">
    {parts.map((p) => (
      <li key={p.key}>
        <p className="mb-2 flex justify-between text-sm"><span>{p.label}</span><b>{p.points} of {p.outOf}</b></p>
        <div className="meter"><i style={{ transform: `scaleX(${p.points / p.outOf})` }} /></div>
        {p.why && <small className="mt-1 block">{p.why}</small>}
      </li>
    ))}
  </ul>
);

export const KeyValue = ({ label, children, className }) => <div className="kv"><span>{label}</span><b className={className}>{children}</b></div>;

export const Empty = ({ children }) => <p className="px-4 py-8 text-center text-mut">{children}</p>;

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
    <header className="flex min-h-11 items-center justify-between gap-3">
      <Button variant="round" aria-label="Back" onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate(back))}><ChevronLeft size={18} /></Button>
      <h1 className="flex-1 text-center !text-lg" tabIndex={-1}>{title}</h1>
      {right ?? <span className="w-11" />}
    </header>
  );
}
