import { useSyncExternalStore } from "react";
import { useSelector } from "react-redux";

const query = window.matchMedia("(prefers-color-scheme: dark)");
const subscribe = (notify) => {
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

// The person's own choice, or the device's setting until they make one.
export const useDark = () => {
  const device = useSyncExternalStore(subscribe, () => query.matches);
  return useSelector((state) => state.ui.dark) ?? device;
};
