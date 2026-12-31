import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { useWide } from "@/hooks/useWide";
import PaymentDetail from "./PaymentDetail";

// On a wide screen, shows the chosen payment beside the page. Without a choice it opens the first one listed.
export default function WithSidePanel({ first, children }) {
  const wide = useWide();
  const [params] = useSearchParams();
  const transactions = useSelector((state) => state.payments.transactions);
  if (!wide) return children(null);
  const chosen = transactions.find((t) => t.id === params.get("payment")) ?? first;
  return (
    <div className="cols">
      <div className="left">{children(chosen?.id)}</div>
      {chosen && <PaymentDetail key={chosen.id} payment={chosen} />}
    </div>
  );
}
