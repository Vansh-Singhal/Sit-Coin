import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { PhoneHeader } from "@/components/glass/Bits";
import { Logo } from "@/components/glass/Coin";
import { Glass, Segmented } from "@/components/glass/Glass";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { useWide } from "@/hooks/useWide";
import { loadSession } from "@/redux/authSlice";
import api, { errorText } from "@/utils/api";

const fields = {
  fullname: { label: "Full name", autoComplete: "name" },
  contact: { label: "Mobile number", type: "tel", inputMode: "numeric", autoComplete: "tel-national", placeholder: "10 digits" },
  email: { label: "Email", type: "email", autoComplete: "email" },
};
const screens = {
  login: { title: "Sign in", names: ["email"], url: "/user/login", next: "/home" },
  signup: { title: "New account", names: ["fullname", "contact", "email"], url: "/user/register", next: "/home" },
  team: { title: "Team sign in", names: ["email"], url: "/admin/login", next: "/team" },
};

export default function SignIn({ kind }) {
  const wide = useWide();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const status = useSelector((state) => state.auth.status);
  const [form, setForm] = useState({ fullname: "", contact: "", email: "", password: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const { title, names, url, next } = screens[kind];

  if (!busy && status === (kind === "team" ? "team" : "user")) return <Navigate to={next} replace />;

  const set = (name) => ({ name, value: form[name], error: error?.field === name && error.text, onChange: (e) => { setForm({ ...form, [name]: e.target.value }); setError(null); } });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post(url, Object.fromEntries([...names, "password"].map((n) => [n, form[n]])));
      await dispatch(loadSession());
      navigate(next, { replace: true });
    } catch (err) {
      setError({ field: err.response?.data?.field, text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };
  const known = [...names, "password"].includes(error?.field);

  return (
    <div className="page bare login">
      <i className="coin-at" />
      {wide ? <Link to="/" className="absolute left-11 top-6"><Logo /></Link> : <PhoneHeader title={title} back="/" />}
      <Glass morph="main" className="mx-auto mt-[74px] max-w-[460px] min-[1080px]:mt-[60px]" inner="px-[22px] pb-6 pt-14 min-[1080px]:px-9 min-[1080px]:pt-16">
        {wide && <h1 className="sr-only" tabIndex={-1}>{title}</h1>}
        {kind !== "team" && <Segmented name="account" className="mb-4" options={[["login", "Sign in"], ["signup", "New account"]]} value={kind} onChange={(k) => { setError(null); navigate(`/${k}`, { replace: true }); }} />}
        <form className="grid gap-3" onSubmit={submit} noValidate>
          {names.map((n) => <Field key={n} {...fields[n]} {...set(n)} />)}
          <Field label={kind === "signup" ? "Password, at least 8 characters" : "Password"} type="password" autoComplete={kind === "signup" ? "new-password" : "current-password"} {...set("password")} />
          {error && !known && <p className="text-center font-semibold text-bad" role="alert">{error.text}</p>}
          <Button type="submit" wide className="mt-3" disabled={busy}>{busy ? "One moment…" : kind === "signup" ? "Create account" : "Sign in"}</Button>
        </form>
        {kind === "signup" && <p className="mt-4 text-center"><small>You start with ₹1,000 of play money. No real money is used.</small></p>}
      </Glass>
    </div>
  );
}
