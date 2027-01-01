import { useEffect, useLayoutEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { useWide } from "@/hooks/useWide";
import { CoinArt } from "./Coin";

const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

export default function Backdrop() {
  const { pathname } = useLocation();
  const wide = useWide();
  const flips = useSelector((state) => state.ui.flips);
  const status = useSelector((state) => state.auth.status);
  const back = useRef(null);
  const coin = useRef(null);
  const screen = pathname.split("/")[1];

  // The coin glides to wherever the current screen left a .coin-at marker, and hides when there is none.
  useLayoutEffect(() => {
    const place = () => {
      const marker = document.querySelector(".coin-at");
      coin.current.style.opacity = marker ? 1 : 0;
      if (!marker) return;
      const at = marker.getBoundingClientRect();
      coin.current.style.width = `${at.width}px`;
      coin.current.style.transform = `translate(${at.left}px, ${at.top - back.current.getBoundingClientRect().top}px) rotate(${screen === "home" ? 12 : 0}deg)`;
    };
    place();
    const watcher = new ResizeObserver(place);
    watcher.observe(document.body);
    return () => watcher.disconnect();
  }, [screen, pathname, wide, status]);

  useEffect(() => {
    if (!flips || calm.matches) return;
    coin.current.firstChild.animate([{ transform: "rotateY(0)" }, { transform: "rotateY(720deg)" }], { duration: 1100, easing: "cubic-bezier(.22,1,.36,1)" });
  }, [flips]);

  return <div className="back" ref={back} aria-hidden="true"><div className="coin" ref={coin}><CoinArt id="big" /></div></div>;
}
