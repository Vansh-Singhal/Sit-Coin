import { useDeferredValue, useState } from "react";
import { useSelector } from "react-redux";
import { API_BASE } from "@/utils/constant";
import { cleanAmount, firstName, spacedAccount, toPaise, withCommas } from "@/utils/format";

export default function MyQR() {
  const user = useSelector((state) => state.auth.user);
  const [amount, setAmount] = useState("");
  const paise = useDeferredValue(toPaise(amount));
  return (
    <div className="grid justify-items-center">
      <img key={paise} className="my-4 w-52 rounded-lg bg-white p-3" width="208" height="208" src={`${API_BASE}/user/qr${paise ? `?amount=${paise}` : ""}`} alt={`QR code to pay ${firstName(user)}`} />
      <p className="text-mut">{spacedAccount(user.account_number)}</p>
      <label className="box mt-3">
        <span aria-hidden="true">₹</span><span className="sr-only">Amount to ask for</span>
        <input inputMode="decimal" value={withCommas(amount)} onChange={(e) => setAmount(cleanAmount(e.target.value))} placeholder="Add an amount (optional)" />
      </label>
    </div>
  );
}
