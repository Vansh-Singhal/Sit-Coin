const RUPEE = "M70 62h60M70 86h60M84 62c40 0 40 48 0 48H70l44 40";

export const CoinArt = ({ id, className }) => (
  <svg aria-hidden="true" viewBox="0 0 200 200" className={className}>
    <defs>
      <linearGradient id={`rim-${id}`} x1=".15" y1="0" x2=".85" y2="1">
        <stop stopColor="var(--c1)" /><stop offset=".5" stopColor="var(--c2)" /><stop offset="1" stopColor="var(--c3)" />
      </linearGradient>
      <linearGradient id={`dip-${id}`} x1=".85" y1="1" x2=".15" y2="0">
        <stop stopColor="var(--c1)" /><stop offset=".55" stopColor="var(--c2)" /><stop offset="1" stopColor="var(--c3)" />
      </linearGradient>
    </defs>
    <circle cx="100" cy="100" r="98" fill={`url(#rim-${id})`} />
    <circle cx="100" cy="100" r="80" fill={`url(#dip-${id})`} />
    <circle cx="100" cy="100" r="76" fill="var(--c2)" />
    <path d={RUPEE} fill="none" stroke="var(--cink)" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const Logo = () => (
  <span className="flex min-h-11 items-center gap-2 text-lg font-semibold">
    <svg aria-hidden="true" viewBox="0 0 200 200" className="w-7">
      <circle cx="100" cy="100" r="100" fill="var(--act)" />
      <path d={RUPEE} fill="none" stroke="var(--onact)" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    Payfikar
  </span>
);
