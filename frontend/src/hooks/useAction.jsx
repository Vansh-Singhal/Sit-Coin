import { useCallback, useState } from "react";
import { toast } from "react-toastify";
import { errorText } from "@/utils/api";

// Runs one server action at a time and shows its error. Returns undefined when it failed.
export const useAction = () => {
  const [busy, setBusy] = useState(false);
  const run = useCallback(async (work) => {
    setBusy(true);
    try {
      return await work();
    } catch (error) {
      toast.error(errorText(error));
      return undefined;
    } finally {
      setBusy(false);
    }
  }, []);
  return [run, busy];
};
