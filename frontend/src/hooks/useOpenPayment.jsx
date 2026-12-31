import { useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useWide } from "./useWide";

// Opens a payment in the side panel on a wide screen, and as its own screen on a phone.
export const useOpenPayment = () => {
  const wide = useWide();
  const navigate = useNavigate();
  const [, setParams] = useSearchParams();
  return useCallback(
    (id) => {
      if (!wide) return navigate(`/payments/${id}`);
      setParams((params) => { params.set("payment", id); return params; }, { replace: true });
    },
    [wide, navigate, setParams],
  );
};
