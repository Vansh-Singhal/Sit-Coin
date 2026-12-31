import { UNDO_WINDOW } from "./constant.jsx";
import { timeLeft } from "./format.js";

export const canUndo = (p) => Boolean(p.undoUntil) && new Date(p.undoUntil) > Date.now();
export const undoPart = (p) => Math.min(1, Math.max(0, (new Date(p.undoUntil) - Date.now()) / UNDO_WINDOW));
export const isOpen = (r) => Boolean(r) && ["asked", "review"].includes(r.status);

// Someone asked for this payment back and is waiting for this person's answer.
export const needsAnswer = (p) => isOpen(p.reversal) && !p.reversal.mine && !p.reversal.reply;

// A short label for lists: [text, tone]
export const paymentTag = (p) => {
  if (p.status === "held") return ["Can still cancel", ""];
  if (p.status === "cancelled") return ["Cancelled", ""];
  if (p.status === "failed") return ["Failed", "text-bad"];
  if (p.status === "reversed") return [p.out ? "Refunded" : "Returned", "text-good"];
  if (needsAnswer(p)) return ["Needs you", "text-bad"];
  if (p.reversal?.status === "asked") return ["Waiting for reply", ""];
  if (p.reversal?.status === "review") return ["With our team", ""];
  if (p.reversal?.status === "refused" && p.out) return ["Not refunded", ""];
  return null;
};

export const undoText = (p) => `${timeLeft(p.undoUntil)} to undo`;

export const toCsv = (payments, modes) => {
  const cell = (value) => {
    // A leading = + - @ would run as a formula in a spreadsheet.
    const text = String(value).replace(/^[=+\-@]/, "'$&");
    return `"${text.replace(/"/g, '""')}"`;
  };
  const rows = payments.map((p) => [new Date(p.createdAt).toLocaleString("en-IN"), p.other.fullname, p.out ? "Sent" : "Received", modes[p.mode], p.status, p.note].map(cell).concat(p.amount / 100));
  return [["Date", "Person", "Direction", "Method", "Status", "Note", "Amount"].join(","), ...rows.map((r) => r.join(","))].join("\n");
};
