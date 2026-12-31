import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { looksAlike, median, routeUndo, scoreUndo, slipCheck } from '../services/insight.js';
import { DAY, HOUR, MINUTE, RUPEE } from '../utils/rules.js';

const now = Date.now();
const priya = { _id: 'priya', fullname: 'Priya Sharma' };
const shah = { _id: 'shah', fullname: 'Priya Shah' };
const kabir = { _id: 'kabir', fullname: 'Kabir Mehta' };
const people = [priya, shah, kabir];
const paid = (receiver, rupees, age, more = {}) => ({ receiver: receiver._id, amount: rupees * RUPEE, createdAt: new Date(now - age), ...more });
const regular = [paid(kabir, 500, 5 * DAY), paid(kabir, 500, 12 * DAY), paid(kabir, 450, 19 * DAY), paid(priya, 2000, 3 * DAY), paid(priya, 1800, 10 * DAY)];

const check = (receiver, rupees, history = regular, balance = 1e8) => slipCheck({ receiver, amount: rupees * RUPEE, balance, history, people, now }).warnings.map((w) => w.code);
const score = (reason, payment, receiver, history = regular, requests = []) => scoreUndo({ payment, receiver, reason, history, people, requests, now });

describe('slip check', () => {
    it('stays quiet for a normal payment', () => assert.deepEqual(check(kabir, 500), []));
    it('notices an extra zero', () => assert.deepEqual(check(kabir, 5000), ['amount']));
    it('notices the same payment twice', () => assert.deepEqual(check(kabir, 500, [paid(kabir, 500, 4 * MINUTE), ...regular]), ['twice']));
    it('notices a similar name', () => assert.deepEqual(check(shah, 300), ['name']));
    it('does not warn about the person who is usually paid', () => assert.deepEqual(check(priya, 1900), []));
    it('notices a large first payment, even for a new account', () => assert.deepEqual(check(kabir, 20000, []), ['new']));
    it('notices a payment that empties the balance', () => assert.deepEqual(check(kabir, 6000, [paid(kabir, 5000, DAY)], 6100 * RUPEE), ['balance']));
});

describe('undo score', () => {
    it('always adds up to its parts and stays within 0 and 100', () => {
        for (const reason of ['wrong_person', 'wrong_amount', 'sent_twice', 'other']) {
            for (const rupees of [1, 500, 25000, 100000]) {
                for (const age of [0, HOUR, 7 * DAY]) {
                    const { score: total, parts } = score(reason, paid(kabir, rupees, age), kabir);
                    assert.equal(total, parts.reduce((sum, p) => sum + p.points, 0));
                    assert.ok(total >= 0 && total <= 100);
                    assert.ok(parts.every((p) => p.points >= 0 && p.points <= p.outOf && p.why));
                }
            }
        }
    });
    it('refunds a quick double payment at once', () => {
        const twin = [paid(kabir, 500, 6 * MINUTE), ...regular];
        assert.ok(score('sent_twice', paid(kabir, 500, 5 * MINUTE), kabir, twin).score >= 70);
    });
    it('does not let both halves of a double payment count', () => {
        const twin = [paid(kabir, 500, 6 * MINUTE, { status: 'reversed' }), ...regular];
        assert.ok(score('sent_twice', paid(kabir, 500, 5 * MINUTE), kabir, twin).score < 70);
    });
    it('does not believe a reason the history contradicts', () => {
        const payment = paid(kabir, 500, HOUR);
        assert.ok(score('wrong_person', payment, kabir).score < 70);
        assert.ok(score('wrong_amount', payment, kabir).score < 70);
        assert.ok(score('sent_twice', payment, kabir).score < 70);
    });
    it('is never instant for a shop paid by QR code and then regretted', () => {
        const shop = { _id: 'shop', fullname: 'Corner Store' };
        const result = score('wrong_person', { ...paid(shop, 300, MINUTE), mode: 'qr' }, shop);
        assert.equal(routeUndo({ ...result, amount: 300 * RUPEE, waited: MINUTE, receiverBalance: 1e6, instantThisMonth: 0 }).route, 'asked');
    });
    it('gives no evidence points when the receiver asked for the money', () => {
        const { parts } = score('wrong_person', { ...paid(shah, 300, MINUTE), request: 'x' }, shah);
        assert.equal(parts.find((p) => p.key === 'evidence').points, 0);
    });
    it('drops with time, amount and a bad record', () => {
        const base = score('wrong_person', paid(shah, 500, MINUTE), shah).score;
        assert.ok(score('wrong_person', paid(shah, 500, 3 * DAY), shah).score < base);
        assert.ok(score('wrong_person', paid(shah, 50000, MINUTE), shah).score < base);
        assert.ok(score('wrong_person', paid(shah, 500, MINUTE), shah, regular, [{ status: 'refused' }]).score < base);
    });
});

describe('who decides', () => {
    const proof = (points) => [{ key: 'evidence', points }];
    const base = { score: 90, parts: proof(35), waited: MINUTE, amount: 500 * RUPEE, receiverBalance: 1e6, instantThisMonth: 0 };
    const route = (change) => routeUndo({ ...base, ...change }).route;
    it('refunds a high score', () => assert.equal(route({}), 'refunded'));
    it('asks the receiver for a middle score', () => assert.equal(route({ score: 55 }), 'asked'));
    it('sends a low score to the team', () => assert.equal(route({ score: 39 }), 'review'));
    it('asks when proof is weak, a day has passed, the amount is large, the money is gone, or it happens too often', () => {
        assert.equal(route({ parts: proof(10) }), 'asked');
        assert.equal(route({ waited: DAY + 1 }), 'asked');
        assert.equal(route({ amount: 20000 * RUPEE, receiverBalance: 1e9 }), 'asked');
        assert.equal(route({ receiverBalance: 100 }), 'asked');
        assert.equal(route({ instantThisMonth: 3 }), 'asked');
    });
});

it('median and name matching', () => {
    assert.equal(median([]), null);
    assert.equal(median([5, 1, 3]), 3);
    assert.equal(median([1, 4]), 3);
    assert.ok(looksAlike('Rohan Das', 'Rohan Dass'));
    assert.ok(!looksAlike('Kabir Mehta', 'Meera Iyer'));
});
