import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useAction } from "@/hooks/useAction";
import { loadSession } from "@/redux/authSlice";
import api from "@/utils/api";

// Demo only: look at the same payments as the other person, or as the team.
export default function DemoBar() {
  const { user, status } = useSelector((state) => state.auth);
  const [people, setPeople] = useState([]);
  const [run, busy] = useAction();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/user/demo/people").then(({ data }) => setPeople(data.people)).catch(() => {});
  }, []);

  const change = (id) =>
    run(async () => {
      await api.post("/user/demo/switch", { id: id === "team" ? null : id });
      await dispatch(loadSession());
      navigate(id === "team" ? "/team" : "/home");
    });

  return (
    <div className="relative z-30 flex min-h-[48px] items-center justify-center gap-2 bg-solid px-4 text-sm">
      <label htmlFor="demo-as">Demo. You are</label>
      <select id="demo-as" className="h-11 max-w-[55vw] cursor-pointer rounded-full bg-track px-3 font-semibold [&>option]:bg-solid" disabled={busy || !people.length} value={status === "team" ? "team" : (user?.id ?? "")} onChange={(e) => change(e.target.value)}>
        {people.map((p) => <option key={p.id} value={p.id}>{p.fullname}</option>)}
        <option value="team">The review team</option>
      </select>
    </div>
  );
}
