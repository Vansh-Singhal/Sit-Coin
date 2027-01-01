import assert from "node:assert/strict";
import { it } from "node:test";
import { undoDays } from "./payment.js";
import { cleanAmount, timeLeft, toPaise, withCommas } from "./format.js";
import { monthSoFar } from "./insights.js";
import { parseCommand } from "./parseCommand.js";

const people = ["Kabir Mehta", "Priya Sharma", "Priya Shah", "Ananya Rao"].map((fullname) => ({ fullname }));
const read = (text) => {
  const r = parseCommand(text, people);
  return [r.kind, r.amount, r.people.map((p) => p.fullname).join("+"), r.note];
};

it("reads the way people write", () => {
  assert.deepEqual(read("500 to kabir for dinner"), ["send", 50000, "Kabir Mehta", "dinner"]);
  assert.deepEqual(read("Send ₹1,250.50 to priya sharma"), ["send", 125050, "Priya Sharma", ""]);
  assert.deepEqual(read("ask kabir 1.5k for the match"), ["ask", 150000, "Kabir Mehta", "the match"]);
  assert.deepEqual(read("ask ananya for 300"), ["ask", 30000, "Ananya Rao", ""]);
  assert.deepEqual(read("split 900 with kabir and ananya for lunch"), ["split", 90000, "Kabir Mehta+Ananya Rao", "lunch"]);
  assert.deepEqual(read("kab 20"), ["send", 2000, "Kabir Mehta", ""]);
  assert.deepEqual(read("2 lakh to ananya"), ["send", 20000000, "Ananya Rao", ""]);
});

it("asks when a name fits two people", () => {
  assert.equal(parseCommand("200 to priya", people).unclear.length, 2);
  assert.equal(parseCommand("200 to priya sha", people).unclear?.length ?? 0, 2);
  assert.equal(parseCommand("200 to zoya", people).unknown[0], "zoya");
});

it("tells phone and account numbers from amounts", () => {
  const phone = parseCommand("250 to 98765 55512", people);
  assert.deepEqual([phone.amount, phone.number], [25000, "9876555512"]);
  assert.equal(parseCommand("pay 501000555123 100", people).number, "501000555123");
  assert.equal(parseCommand("  ", people), null);
});

it("cleans and formats amounts", () => {
  assert.equal(cleanAmount("₹1,2a3.456"), "123.45");
  assert.equal(cleanAmount("007"), "7");
  assert.equal(cleanAmount("."), "0.");
  assert.equal(withCommas("1234567.5"), "12,34,567.5");
  assert.equal(toPaise("19.99"), 1999);
  assert.equal(timeLeft(1000 * 60 * 60 * 49, 0), "3 days");
});

it("compares this month with the same point last month", () => {
  const now = new Date(2026, 4, 15, 12);
  const sent = (month, date, amount, more) => ({ out: true, status: "completed", amount, createdAt: new Date(2026, month, date), ...more });
  const result = monthSoFar([sent(4, 2, 500), sent(3, 10, 800), sent(3, 28, 900), sent(4, 3, 100, { out: false }), sent(4, 4, 70, { status: "reversed" })], now);
  assert.deepEqual(result, { sent: 500, received: 100, before: 800 });
});

it("the undo ring shows as many parts as the text says days", () => {
  const hour = 3_600_000;
  for (const hours of [167.9, 145, 100, 49, 25]) {
    const undoUntil = Date.now() + hours * hour;
    assert.equal(`${undoDays({ undoUntil })} days`, timeLeft(undoUntil));
  }
  assert.equal(undoDays({ undoUntil: Date.now() + 2 * hour }), 1);
});
