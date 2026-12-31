import { useEffect, useState } from "react";
import { Check, Search } from "lucide-react";
import { useSelector } from "react-redux";
import { Avatar, Empty } from "@/components/glass/Bits";
import { Row } from "@/components/glass/Glass";
import api from "@/utils/api";
import { maskPhone } from "@/utils/format";

// Lists the people someone pays, most likely first. A full mobile or account number finds anyone else.
export default function PersonPicker({ chosen, onPick, initial = "", limit = 6 }) {
  const people = useSelector((state) => state.payments.people);
  const [text, setText] = useState(initial);
  const [found, setFound] = useState(null);
  const digits = text.replace(/[\s-]/g, "");
  const isNumber = /^\d+$/.test(digits);
  const complete = isNumber && [10, 12].includes(digits.length);

  useEffect(() => {
    setFound(null);
    if (!complete) return;
    let current = true;
    const timer = setTimeout(() => {
      api.get("/user/find", { params: { q: digits } })
        .then(({ data }) => current && setFound({ person: data.person }))
        .catch(() => current && setFound({ person: null }));
    }, 250);
    return () => { current = false; clearTimeout(timer); };
  }, [digits, complete]);

  const matches = people.filter((p) => (isNumber ? p.contact.includes(digits) : p.fullname.toLowerCase().includes(text.trim().toLowerCase())));
  const extra = chosen.filter((c) => !matches.some((p) => p.id === c.id));
  const list = found?.person && !matches.some((p) => p.id === found.person.id) ? [found.person, ...matches] : [...extra, ...matches];

  return (
    <div className="mt-3">
      <label className="box mb-2">
        <Search size={18} aria-hidden="true" />
        <span className="sr-only">Name or 10-digit mobile number</span>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Name or mobile number" autoComplete="off" />
      </label>
      <div className="grid gap-1.5">
        {list.slice(0, limit).map((p) => (
          <Row key={p.id} aria-pressed={chosen.some((c) => c.id === p.id)} onClick={() => onPick(p)}>
            <Avatar person={p} />
            <span className="n"><b>{p.fullname}</b><small>{maskPhone(p.contact)}</small></span>
            {chosen.some((c) => c.id === p.id) && <Check size={18} />}
          </Row>
        ))}
      </div>
      {!list.length && (
        <Empty>
          {!text && "Type a 10-digit mobile number to find someone."}
          {text && !isNumber && "Nobody you know by that name. Try their mobile number."}
          {isNumber && !complete && "Keep going. Mobile numbers have 10 digits."}
          {complete && (found ? "Nobody on Payfikar has this number." : "Looking…")}
        </Empty>
      )}
    </div>
  );
}
