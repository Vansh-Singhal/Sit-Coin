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
  const record = (u) => (u.asked ? `Asked for ${u.asked} back${u.refused ? `, ${u.refused} refused` : ""}` : "Never asked for a payment back");
  return (
    <div className="page">
      <h1 className="flex min-h-[46px] items-center" tabIndex={-1}>People</h1>
      <Glass className="mt-3" inner="px-5 py-3">
        {!users.length && <Empty>Nobody has joined yet.</Empty>}
        <ul>
          {users.map((u) => (
            <li key={u.id} className="set first:border-0">
              <span className="flex min-w-0 items-center gap-3"><Avatar person={u} /><span className="min-w-0"><b className="block truncate">{u.fullname}</b><small className={cn(u.blocked && "!text-bad")}>{u.blocked ? "Blocked from sending" : record(u)}</small></span></span>
              <Button variant="chip" disabled={busy} onClick={() => block(u)} aria-label={`${u.blocked ? "Unblock" : "Block"} ${u.fullname}`}>{!u.blocked && <Ban size={15} />}{u.blocked ? "Unblock" : "Block"}</Button>
            </li>
          ))}
        </ul>
      </Glass>
    </div>
  );
}
