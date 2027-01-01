import { useEffect, useLayoutEffect } from "react";
import { ArrowLeftRight, House, Inbox, LogOut, ScanLine, Search, ShieldCheck, Undo2, UserRound, Users } from "lucide-react";
import { motion } from "motion/react";
import { useDispatch, useSelector } from "react-redux";
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Avatar } from "@/components/glass/Bits";
import { Logo } from "@/components/glass/Coin";
import Backdrop from "@/components/glass/Backdrop";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/useAction";
import { useWide } from "@/hooks/useWide";
import { glide } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { signOut } from "@/redux/authSlice";
import Notices from "./Notices";

const userTabs = [["/home", House, "Home"], ["/history", ArrowLeftRight, "History"], ["/undo", Undo2, "Undo"], ["/you", UserRound, "You"]];
const teamTabs = [["/team", Inbox, "Requests"], ["/team/people", Users, "People"], ["/team/refunds", ShieldCheck, "Refunds"]];

const isActive = (tab, pathname) => tab === pathname || (tab === "/home" && /^\/(send|ask|payments)/.test(pathname)) || (tab === "/team" && /^\/team\/requests/.test(pathname));

function SearchBox() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const change = (q) => navigate(`/history?q=${encodeURIComponent(q)}`, { replace: pathname === "/history" });
  return (
    <label className="box !min-h-11 !w-44 !px-3">
      <Search size={18} aria-hidden="true" />
      <span className="sr-only">Search payments</span>
      <input className="!h-11" value={pathname === "/history" ? (params.get("q") ?? "") : ""} onChange={(e) => change(e.target.value)} placeholder="Search" />
    </label>
  );
}

function TopBar({ tabs, team }) {
  const { pathname } = useLocation();
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const [run] = useAction();
  return (
    <header className="topbar">
      <Link to={tabs[0][0]} className="justify-self-start"><Logo /></Link>
      <nav className="g" aria-label="Main">
        <i className="sh rounded-[14px]" />
        <div className="in seg">
          {tabs.map(([to, , label]) => {
            const active = isActive(to, pathname);
            return (
              <Link key={to} to={to} aria-current={active ? "page" : undefined}>
                {active && <motion.i layoutId="top-tab" transition={glide} style={{ borderRadius: 10 }} />}
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
      <div className="flex justify-end gap-2">
        {team ? <Button variant="chip" onClick={() => run(() => dispatch(signOut()))}><LogOut size={18} /> Sign out</Button> : (
          <>
            <SearchBox />
            <Notices />
            <Link to="/you"><span className="sr-only">You</span><Avatar person={user} className="!h-11 !w-11" /></Link>
          </>
        )}
      </div>
    </header>
  );
}

function TabBar({ tabs, team }) {
  const { pathname } = useLocation();
  const dispatch = useDispatch();
  const [run] = useAction();
  const tab = ([to, Icon, label]) => {
    const active = isActive(to, pathname);
    return <Link key={to} to={to} aria-current={active ? "page" : undefined}><Icon size={20} />{label}</Link>;
  };
  return (
    <nav className="g tabbar" aria-label="Main">
      <i className="sh" />
      <div className="in">
        {team ? <>{tabs.map(tab)}<button type="button" onClick={() => run(() => dispatch(signOut()))}><LogOut size={20} />Sign out</button></> : (
          <>
            {tabs.slice(0, 2).map(tab)}
            <Link to="/send?mode=qr" className="scan" aria-label="Scan to pay"><ScanLine size={20} /></Link>
            {tabs.slice(2).map(tab)}
          </>
        )}
      </div>
    </nav>
  );
}

export default function Layout() {
  const wide = useWide();
  const { pathname } = useLocation();
  const status = useSelector((state) => state.auth.status);
  const team = pathname.startsWith("/team") && status === "team";
  const inApp = team || (status === "user" && !["/", "/login", "/signup", "/team/login"].includes(pathname));
  const focused = /^\/(send|ask|payments|team\/requests)/.test(pathname);
  const tabs = team ? teamTabs : userTabs;

  // Braces matter: newer browsers return a promise from scrollTo, which React would take for a cleanup function.
  useLayoutEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  // Moves keyboard and screen reader focus to the new screen's heading.
  useEffect(() => document.querySelector("h1")?.focus({ preventScroll: true }), [pathname]);

  return (
    <div className={cn("relative min-h-dvh overflow-x-clip", wide ? "pc" : "phone")}>
      <div className="relative">
        <Backdrop />
        {inApp && wide && <TopBar tabs={tabs} team={team} />}
        <main><Outlet /></main>
        {inApp && !wide && !focused && <TabBar tabs={tabs} team={team} />}
      </div>
    </div>
  );
}
