// All amounts from the server are whole paise.
export const rupees = (paise) =>
  "₹" +
  (paise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: paise % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  });

export const toPaise = (text) => Math.round(Number(String(text).replace(/,/g, "") || 0) * 100);

// Keeps what someone types as a valid amount: digits, one dot, two decimals.
export const cleanAmount = (text) => {
  const [whole, ...rest] = String(text).replace(/[^\d.]/g, "").split(".");
  const rupeesPart = whole.replace(/^0+(?=\d)/, "").slice(0, 7);
  return rest.length ? `${rupeesPart || 0}.${rest.join("").slice(0, 2)}` : rupeesPart;
};

export const withCommas = (text) => {
  if (!text) return "";
  const [whole, decimals] = text.split(".");
  return Number(whole || 0).toLocaleString("en-IN") + (decimals === undefined ? "" : `.${decimals}`);
};

export const day = (date) => new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export const dayAndTime = (date) =>
  new Date(date).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });

export const firstName = (person) => person.fullname.split(" ")[0];

export const initials = (name) => name.split(/\s+/).map((word) => word[0]).join("").slice(0, 2).toUpperCase();

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

export const timeLeft = (until, now = Date.now()) => {
  const minutes = Math.max(0, Math.ceil((new Date(until) - now) / 60000));
  if (minutes <= 60) return plural(minutes, "minute");
  if (minutes < 24 * 60) return plural(Math.ceil(minutes / 60), "hour");
  return plural(Math.ceil(minutes / 1440), "day");
};

export const maskPhone = (contact) => contact.replace(/(\d{5})(\d{5})/, "$1 $2");
export const spacedAccount = (account) => account.replace(/(\d{4})(?=\d)/g, "$1 ");
