import { useState } from "react";
import { Bell } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Empty } from "@/components/glass/Bits";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useAction } from "@/hooks/useAction";
import { cn } from "@/lib/utils";
import { setUser } from "@/redux/authSlice";
import api from "@/utils/api";
import { dayAndTime } from "@/utils/format";

export default function Notices() {
  const unread = useSelector((state) => state.auth.user?.unread ?? 0);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [run] = useAction();
  const [open, setOpen] = useState(false);
  const [list, setList] = useState(null);

  const show = () => {
    setOpen(true);
    run(async () => {
      const { data } = await api.get("/user/notifications");
      setList(data.notifications);
      if (unread) {
        await api.post("/user/notifications/read");
        dispatch(setUser({ unread: 0 }));
      }
    });
  };

  return (
    <>
      <Button variant="round" onClick={show} aria-label={unread ? `Notices, ${unread} new` : "Notices"}>
        <Bell size={18} />
        {unread > 0 && <i className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-ring px-1 text-xs font-medium not-italic text-(--onact)">{unread}</i>}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Notices">
        <ul className="mt-3">
          {list?.map((n) => (
            <li key={n.id} className="border-t border-line">
              <button type="button" className="block min-h-14 w-full py-2 text-left" onClick={() => { setOpen(false); if (n.link) navigate(n.link); }}>
                <span className={cn("block", !n.read && "font-medium")}>{n.text}</span>
                <small>{dayAndTime(n.createdAt)}</small>
              </button>
            </li>
          ))}
        </ul>
        {list && !list.length && <Empty>Nothing yet. We tell you here when money moves.</Empty>}
        <Button wide variant="glass" className="mt-4" onClick={() => setOpen(false)}>Close</Button>
      </Dialog>
    </>
  );
}
