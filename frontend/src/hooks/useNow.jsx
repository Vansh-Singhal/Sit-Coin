import { useEffect, useState } from "react";

// The current time, refreshed on a timer while a countdown is on screen.
export const useNow = (every, active = true) => {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(timer);
  }, [every, active]);
  return now;
};
