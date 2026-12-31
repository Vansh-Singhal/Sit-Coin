import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import api, { errorText } from "@/utils/api";

// Loads one team list and keeps it fresh while it is on screen.
export const useTeamData = (path, key) => {
  const [data, setData] = useState(null);
  const load = useCallback(() => api.get(`/admin/${path}`).then((res) => setData(res.data[key])), [path, key]);
  useEffect(() => {
    load().catch((error) => toast.error(errorText(error)));
    const timer = setInterval(() => !document.hidden && load().catch(() => {}), 10000);
    return () => clearInterval(timer);
  }, [load]);
  return [data, load];
};
