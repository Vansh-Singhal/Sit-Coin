import { useState } from "react";
import { Camera, Copy, LogOut, Plus } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { Avatar, KeyValue } from "@/components/glass/Bits";
import { Glass } from "@/components/glass/Glass";
import MyQR from "@/components/payments/MyQR";
import { Button } from "@/components/ui/button";
import { Field, Switch } from "@/components/ui/field";
import { useAction } from "@/hooks/useAction";
import { setUser, signOut } from "@/redux/authSlice";
import { setDark, setHideBalance } from "@/redux/uiSlice";
import api from "@/utils/api";
import { maskPhone, rupees, spacedAccount } from "@/utils/format";
import { useDark } from "@/hooks/useDark";

export default function You() {
  const user = useSelector((state) => state.auth.user);
  const hidden = useSelector((state) => state.ui.hideBalance);
  const dark = useDark();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [run, busy] = useAction();
  const [name, setName] = useState(null);

  const save = (request) => run(async () => {
    const { data } = await request();
    dispatch(setUser(data.user));
    toast.success(data.message);
    return true;
  });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(user.account_number);
      toast.success("Account number copied");
    } catch {
      toast.error("Your browser blocked copying");
    }
  };

  const photo = (e) => {
    const [file] = e.target.files;
    e.target.value = "";
    if (!file) return;
    const body = new FormData();
    body.append("photo", file);
    save(() => api.post("/user/photo", body));
  };

  return (
    <div className="page">
      <h1 className="flex min-h-[46px] items-center" tabIndex={-1}>You</h1>
      <div className="mt-3 grid gap-4 min-[1080px]:grid-cols-[1fr_400px] min-[1080px]:items-start min-[1080px]:gap-6">
        <Glass morph="main" inner="p-[22px] min-[1080px]:p-7">
          <div className="mb-3 flex items-center gap-3">
            <label className="relative cursor-pointer rounded-full focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ring">
              <Avatar person={user} className="!h-[60px] !w-[60px] !text-lg" />
              <span className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full bg-ring text-solid"><Camera size={15} aria-hidden="true" /></span>
              <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label="Change your photo" onChange={photo} />
            </label>
            <div className="min-w-0 flex-1"><h2 className="truncate">{user.fullname}</h2><small className="block truncate">{user.email}</small></div>
            {name === null && <Button variant="chip" onClick={() => setName(user.fullname)}>Edit name</Button>}
          </div>
          {name !== null && (
            <form className="mb-4 flex items-end gap-2" onSubmit={async (e) => { e.preventDefault(); if (await save(() => api.patch("/user/me", { fullname: name }))) setName(null); }}>
              <Field className="min-w-0 flex-1" label="Full name" autoFocus maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
              <Button type="submit" variant="chip" className="!min-h-[50px]" disabled={busy || !name.trim()}>Save</Button>
            </form>
          )}
          <KeyValue label="Mobile">{maskPhone(user.contact)}</KeyValue>
          <div className="set"><div><small>Account number</small><b>{spacedAccount(user.account_number)}</b></div><Button variant="round" aria-label="Copy the account number" onClick={copy}><Copy size={18} /></Button></div>
          <div className="set"><div><b>Hide my balance</b><small>Shows dots until you tap it</small></div><Switch label="Hide my balance" checked={hidden} onChange={(v) => dispatch(setHideBalance(v))} /></div>
          <div className="set"><div><b>Dark look</b><small>Same glass, at night</small></div><Switch label="Dark look" checked={dark} onChange={(v) => dispatch(setDark(v))} /></div>
          <div className="set"><div><b>Play money</b><small>Balance {rupees(user.balance)}</small></div><Button variant="chip" disabled={busy} onClick={() => save(() => api.post("/user/topup"))}><Plus size={16} /> Add ₹5,000</Button></div>
          <Button variant="glass" wide className="mt-3" onClick={() => run(async () => { await dispatch(signOut()); navigate("/"); })}><LogOut size={18} /> Sign out</Button>
        </Glass>
        <Glass inner="p-[22px]"><h2 className="text-center">Get paid</h2><MyQR /></Glass>
      </div>
    </div>
  );
}
