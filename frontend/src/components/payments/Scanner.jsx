import { useState } from "react";
import { useSelector } from "react-redux";
import { Scanner as QrScanner, setZXingModuleOverrides } from "@yudiel/react-qr-scanner";
import decoder from "zxing-wasm/reader/zxing_reader.wasm?url";
import { Button } from "@/components/ui/button";

// Browsers without a built-in reader use this decoder. Serving it ourselves avoids an outside CDN.
setZXingModuleOverrides({ locateFile: (path, prefix) => (path.endsWith(".wasm") ? decoder : prefix + path) });

// No minimum size, because the library's own default rejects simple 640x480 cameras.
const CAMERA = { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } };

const cameraText = (error) =>
  error?.name === "NotAllowedError" ? "The camera is blocked. Allow it in your browser, or pay by account number." : "We couldn't open a camera. You can pay by account number.";

// Reads Payfikar codes only: payfikar:<12-digit account>?amount=<rupees>
export default function Scanner({ onFound }) {
  const [message, setMessage] = useState("Point the camera at a Payfikar code");
  const demo = useSelector((state) => state.auth.demo);
  const read = ([code]) => {
    const match = /^payfikar:(\d{12})(?:\?amount=(\d+(?:\.\d{1,2})?))?$/.exec(code?.rawValue ?? "");
    if (match) onFound({ account: match[1], amount: match[2] ?? "" });
    else setMessage("That isn't a Payfikar code");
  };
  return (
    <>
      <div className="mt-3 aspect-[4/3] overflow-hidden rounded-[26px] bg-[#0a3a48] text-[#eafffb]">
        <QrScanner onScan={read} onError={(error) => setMessage(cameraText(error))} formats={["qr_code"]} constraints={CAMERA} sound={false} components={{ finder: false }} styles={{ container: { width: "100%", height: "100%" }, video: { objectFit: "cover" } }} />
      </div>
      <p className="mt-3 text-center" role="status">{message}</p>
      {/* Ananya's account in every demo, for visitors with no code to scan. */}
      {demo && <Button wide variant="glass" className="mt-3" onClick={() => onFound({ account: "501000555205", amount: "" })}>Use a sample code</Button>}
    </>
  );
}
