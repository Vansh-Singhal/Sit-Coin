import { Link } from "react-router-dom";
import { Glass } from "@/components/glass/Glass";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="page bare grid min-h-[80dvh] place-content-center">
      <Glass morph="main" inner="p-8 text-center"><h1 tabIndex={-1}>This page isn&apos;t here</h1><p className="mb-6 mt-2 text-mut">The link may be old or mistyped.</p><Button asChild><Link to="/">Back to Payfikar</Link></Button></Glass>
    </div>
  );
}
