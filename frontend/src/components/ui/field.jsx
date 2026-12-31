import { cn } from "@/lib/utils";

export function Field({ label, error, as: Tag = "input", className, ...props }) {
  return (
    <label className={cn("field", className)}>
      <span>{label}</span>
      <Tag className="box" aria-invalid={Boolean(error)} {...props} />
      {error && <small className="font-semibold text-bad" role="alert">{error}</small>}
    </label>
  );
}

export function Switch({ checked, onChange, label }) {
  return <button type="button" role="switch" className="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} />;
}
