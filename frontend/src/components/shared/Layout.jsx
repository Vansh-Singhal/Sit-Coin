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
import { cn } from "@/lib/utils";
import { signOut } from "@/redux/authSlice";
import DemoBar from "./DemoBar";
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
    <label className="box !min-h-[46px] !w-[clamp(130px,13vw,190px)] !px-4">
      <Search size={18} aria-hidden="true" />
      <span className="sr-only">Search payments</span>
      <input className="!h-[46px]" value={pathname === "/history" ? (params.get("q") ?? "") : ""} onChange={(e) => change(e.target.value)} placeholder="Search" />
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
        <i className="sh rounded-[28px]" />
        <div className="in seg">
          {tabs.map(([to, , label]) => {
            const active = isActive(to, pathname);
            return (
              <Link key={to} to={to} aria-current={active ? "page" : undefined}>
                {active && <motion.i layoutId="top-tab" transition={{ type: "spring", stiffness: 320, damping: 30 }} style={{ borderRadius: 22 }} />}
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
      <div className="flex justify-end gap-2.5">
        {team ? <Button variant="chip" onClick={() => run(() => dispatch(signOut()))}><LogOut size={17} /> Sign out</Button> : (
          <>
            <SearchBox />
            <Notices />
            <Link to="/you" aria-label="You"><Avatar person={user} className="!h-[46px] !w-[46px]" /></Link>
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
    return <Link key={to} to={to} aria-current={active ? "page" : undefined}><Icon size={22} />{label}</Link>;
  };
  return (
    <nav className="g tabbar" aria-label="Main">
      <i className="sh rounded-[37px]" />
      <div className="in">
        {team ? <>{tabs.map(tab)}<button type="button" onClick={() => run(() => dispatch(signOut()))}><LogOut size={22} />Sign out</button></> : (
          <>
            {tabs.slice(0, 2).map(tab)}
            <Link to="/send?mode=qr" className="scan" aria-label="Scan to pay"><ScanLine size={25} /></Link>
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
  const { status, demo } = useSelector((state) => state.auth);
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
      {inApp && demo && <DemoBar />}
      <div className="relative">
        <Backdrop />
        {inApp && wide && <TopBar tabs={tabs} team={team} />}
        <main><Outlet /></main>
        {inApp && !wide && !focused && <TabBar tabs={tabs} team={team} />}
      </div>
    </div>
  );
}
