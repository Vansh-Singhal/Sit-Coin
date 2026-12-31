import { useSelector } from "react-redux";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { Empty, PhoneHeader } from "@/components/glass/Bits";
import PaymentDetail from "@/components/payments/PaymentDetail";
import { Button } from "@/components/ui/button";
import { useWide } from "@/hooks/useWide";

export default function Payment() {
  const { id } = useParams();
  const wide = useWide();
  const navigate = useNavigate();
  const payment = useSelector((state) => state.payments.transactions).find((t) => t.id === id);
  if (wide) return <Navigate to={`/history?payment=${id}`} replace />;
  return (
    <div className="page bare pay">
      {payment && <i className="coin-at" />}
      <PhoneHeader title="Payment" />
      {payment ? <PaymentDetail payment={payment} /> : <Empty>We couldn&apos;t find this payment.</Empty>}
      <Button wide variant="glass" className="mt-4" onClick={() => navigate("/home")}>Back to home</Button>
    </div>
  );
}
