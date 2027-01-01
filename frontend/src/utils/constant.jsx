export const API_BASE = "/api";

export const REASONS = [
  ["wrong_person", "Wrong person"],
  ["wrong_amount", "Wrong amount"],
  ["sent_twice", "Sent twice"],
  ["other", "Something else"],
];
export const reasonLabel = (key) => REASONS.find(([k]) => k === key)?.[1] ?? "";

export const MODES = { contact: "Contact", qr: "QR", bank: "Bank" };

export const INSTANT_AT = 70;
export const RECEIVER_AT = 40;
