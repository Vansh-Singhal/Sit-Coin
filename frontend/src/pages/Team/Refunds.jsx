import { KeyValue, Loading } from "@/components/glass/Bits";
import { Glass } from "@/components/glass/Glass";
import { useTeamData } from "@/hooks/useTeamData";
import { rupees } from "@/utils/format";

const outcomes = [["instant", "Refunded at once"], ["receiver", "Settled between the two people"], ["team", "Refunded by the team"], ["refused", "Refused"], ["open", "Still open"]];

export default function Refunds() {
  const [summary] = useTeamData("summary", "summary");
  if (!summary) return <Loading />;
  const total = Object.values(summary.outcomes).reduce((a, b) => a + b, 0);
  return (
    <div className="page">
      <h1 className="flex min-h-11 items-center" tabIndex={-1}>Refunds so far</h1>
      <div className="mt-4 grid gap-4 min-[1080px]:grid-cols-[1fr_440px] min-[1080px]:items-start min-[1080px]:gap-6">
        <Glass morph="main" inner="p-5 min-[1080px]:p-6">
          <small>Money returned</small>
          <strong className="big !text-left">{rupees(summary.returned)}</strong>
          <div className="mt-4">
            <KeyValue label="Waiting for a decision">{rupees(summary.waiting)}</KeyValue>
            <KeyValue label="Payments delivered">{summary.payments.toLocaleString("en-IN")}</KeyValue>
            <KeyValue label="Money delivered">{rupees(summary.moved)}</KeyValue>
            <KeyValue label="Cancelled before leaving">{summary.stopped}</KeyValue>
          </div>
        </Glass>
        <Glass inner="p-5 min-[1080px]:p-6">
          <h2 className="mb-4">{total === 1 ? "1 request" : `${total} requests`}</h2>
          <ul className="grid gap-4">
            {outcomes.map(([key, label]) => (
              <li key={key}><p className="mb-2 flex justify-between text-sm"><span>{label}</span><b>{summary.outcomes[key]}</b></p><div className="meter"><i style={{ transform: `scaleX(${total ? summary.outcomes[key] / total : 0})` }} /></div></li>
            ))}
          </ul>
        </Glass>
      </div>
    </div>
  );
}
