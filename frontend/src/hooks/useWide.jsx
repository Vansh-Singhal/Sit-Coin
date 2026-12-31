import { useSyncExternalStore } from "react";

const query = window.matchMedia("(min-width: 1080px)");
const subscribe = (notify) => {
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

// True on screens wide enough for the layout with a side panel.
export const useWide = () => useSyncExternalStore(subscribe, () => query.matches);
