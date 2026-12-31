import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";
import { Loading } from "@/components/glass/Bits";
import useLiveUpdates from "@/hooks/useLiveUpdates";

const Live = () => {
  useLiveUpdates();
  return <Outlet />;
};

export function ProtectedUserRoute() {
  const status = useSelector((state) => state.auth.status);
  if (status === "loading") return <Loading />;
  if (status !== "user") return <Navigate to={status === "team" ? "/team" : "/login"} replace />;
  return <Live />;
}

export function ProtectedTeamRoute() {
  const status = useSelector((state) => state.auth.status);
  if (status === "loading") return <Loading />;
  return status === "team" ? <Outlet /> : <Navigate to="/team/login" replace />;
}
