import { useEffect, useLayoutEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { useWide } from "@/hooks/useWide";
import { CoinArt } from "./Coin";

// Left and top of each sphere in percent, per screen. They stay near the edges so none sits behind text.
const spots = {
  "": [[-6, 24], [92, 44], [80, 8], [-7, 74]],
  home: [[-6, 24], [92, 38], [95, 81], [-5, 62]],
  payments: [[-5, 46], [91, 74], [88, 11], [2, 11]],
  send: [[92, 33], [-6, 52], [92, 88], [2, 12]],
  ask: [[92, 20], [-6, 44], [92, 74], [-4, 88]],
  history: [[93, 13], [-6, 40], [93, 62], [-5, 82]],
  undo: [[-6, 14], [93, 31], [72, 78], [-5, 56]],
  you: [[86, 5], [-6, 34], [93, 58], [-4, 82]],
  team: [[-6, 13], [93, 50], [80, 82], [-5, 66]],
};
const wideLeft = [-2, 96, 64, 51];
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

export default function Backdrop() {
  const { pathname } = useLocation();
  const wide = useWide();
  const flips = useSelector((state) => state.ui.flips);
  const back = useRef(null);
  const coin = useRef(null);
  const screen = pathname.split("/")[1];

  // The coin glides to wherever the current screen left a .coin-at marker, and hides when there is none.
  useLayoutEffect(() => {
    const place = () => {
      const sizes = wide ? [92, 62, 80, 50] : [60, 46, 54, 42];
      const { clientWidth: width, clientHeight: height } = back.current;
      const balls = back.current.querySelectorAll(".ball");
      (spots[screen] ?? spots[""]).forEach(([x, y], i) => {
        const left = wide ? wideLeft[(i + screen.length) % 4] : x;
        balls[i].style.width = balls[i].style.height = `${sizes[i]}px`;
        balls[i].style.transform = `translate(${(width * left) / 100}px, ${(height * Math.max(y, wide ? 14 : 0)) / 100}px)`;
      });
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
  }, [screen, pathname, wide]);

  useEffect(() => {
    if (!flips || calm.matches) return;
    coin.current.firstChild.animate([{ transform: "rotateY(0)" }, { transform: "rotateY(720deg)" }], { duration: 1100, easing: "cubic-bezier(.2,.8,.3,1)" });
  }, [flips]);

  return (
    <div className="back" ref={back} aria-hidden="true">
      {[0, 1, 2, 3].map((i) => <i key={i} className="ball" />)}
      <div className="coin" ref={coin}><CoinArt id="big" /></div>
    </div>
  );
}
