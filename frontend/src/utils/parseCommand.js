// Turns "500 to Priya for dinner" or "ask kabir 1.2k for tickets" into a filled-in form.
// It runs in the browser and only ever fills the form: the person still presses Pay.

const UNITS = { k: 1000, thousand: 1000, l: 100000, lakh: 100000, lac: 100000 };
const FILLER = new Set("send pay give transfer to ask request get from split between among with and me us the a rs inr rupees rupee bucks please of on".split(" "));

export const parseCommand = (text, people) => {
  let rest = ` ${text.trim()} `;
  if (!rest.trim()) return null;

  const kind = /^\s*split\b/i.test(rest) ? "split" : /^\s*(ask|request|get)\b/i.test(rest) ? "ask" : "send";

  let note = "";
  rest = rest.replace(/\s(?:for|note)\s+(.+)$/i, (_, words) => {
    // "ask Kabir for 300": what follows is the amount, not a note.
    if (/^(₹|rs\.?|inr)?\s*\d/i.test(words)) return ` ${words}`;
    note = words.trim().slice(0, 80);
    return " ";
  });

  let number = "";
  rest = rest.replace(/(?:\+?91[\s-]?)?(?<!\d)(\d{5}[\s-]?\d{5}|\d{4}\s?\d{4}\s?\d{4})(?!\d)/, (_, digits) => {
    number = digits.replace(/\D/g, "");
    return " ";
  });

  let amount = null;
  rest = rest.replace(/(?:₹|\brs\.?|\binr)?\s*(\d[\d,]*(?:\.\d{1,2})?)\s*(k|thousand|lakh|lac|l)?(?![\w.])/i, (_, digits, unit) => {
    amount = Math.round(Number(digits.replace(/,/g, "")) * (UNITS[unit?.toLowerCase()] ?? 1) * 100);
    return " ";
  });

  const words = rest.toLowerCase().split(/[^\p{L}\p{M}'-]+/u).filter((w) => w && !FILLER.has(w));

  // Group words into names: "priya sharma" is one person, "kabir priya" is two.
  const found = [];
  const unclear = [];
  const unknown = [];
  for (let i = 0; i < words.length; i++) {
    const nameParts = (p) => p.fullname.toLowerCase().split(/\s+/);
    let matches = people.filter((p) => nameParts(p).some((part) => part.startsWith(words[i])));
    const exact = matches.filter((p) => nameParts(p).includes(words[i]));
    if (exact.length) matches = exact;
    if (matches.length && words[i + 1]) {
      const both = matches.filter((p) => nameParts(p).some((part) => part !== words[i] && part.startsWith(words[i + 1])));
      if (both.length) {
        matches = both;
        i += 1;
      }
    }
    if (matches.length === 1) found.push(matches[0]);
    else if (matches.length) unclear.push(matches);
    else unknown.push(words[i]);
  }

  return { kind, amount, note, number, people: [...new Set(found)], unclear: unclear[0] ?? null, unknown };
};
