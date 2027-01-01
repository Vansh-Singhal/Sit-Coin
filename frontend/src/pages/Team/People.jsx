import { Ban } from "lucide-react";
import { toast } from "react-toastify";
import { Avatar, Empty, Loading } from "@/components/glass/Bits";
import { Glass } from "@/components/glass/Glass";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/useAction";
import { useTeamData } from "@/hooks/useTeamData";
import { cn } from "@/lib/utils";
import api from "@/utils/api";

export default function People() {
  const [users, reload] = useTeamData("users", "users");
  const [run, busy] = useAction();
  if (!users) return <Loading />;
  const block = (user) =>
    run(async () => {
      const { data } = await api.post(`/admin/users/${user.id}/block`, { blocked: !user.blocked });
      toast.success(data.message);
      await reload();
    });
  const record = (u) => (u.asked ? `${u.asked} request${u.asked === 1 ? "" : "s"}${u.refused ? `, ${u.refused} refused` : ""}` : "No requests");
  return (
    <div className="page">
      <h1 className="flex min-h-11 items-center" tabIndex={-1}>People</h1>
      <Glass className="mt-4" inner="px-5 py-2 min-[1080px]:px-6">
        {!users.length && <Empty>Nobody has joined yet</Empty>}
        <ul className="min-[1080px]:grid min-[1080px]:grid-cols-2 min-[1080px]:gap-x-12">
          {users.map((u) => (
            <li key={u.id} className="set first:border-0 min-[1080px]:nth-2:border-0">
              <span className="flex min-w-0 items-center gap-3"><Avatar person={u} /><span className="min-w-0"><b className="block truncate">{u.fullname}</b><small className={cn(u.blocked && "!text-bad")}>{u.blocked ? "Blocked from sending" : record(u)}</small></span></span>
              <Button variant="chip" disabled={busy} onClick={() => block(u)} aria-label={`${u.blocked ? "Unblock" : "Block"} ${u.fullname}`}>{!u.blocked && <Ban size={18} />}{u.blocked ? "Unblock" : "Block"}</Button>
            </li>
          ))}
        </ul>
      </Glass>
    </div>
  );
}
