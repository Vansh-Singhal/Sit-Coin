// Pure functions that read a person's payment history. No database access, so they are easy to test.
import { DAY, HOUR, MINUTE, RUPEE, rules } from '../utils/rules.js';
import { rupees } from '../utils/format.js';

const clamp = (n) => Math.min(1, Math.max(0, n));
const same = (a, b) => String(a) === String(b);

export const median = (numbers) => {
    if (!numbers.length) return null;
    const sorted = [...numbers].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
};

// What someone normally sends to this person, or in general when there is no history with them yet.
export const usualAmount = (history, receiverId) => {
    const toThem = history.filter((p) => same(p.receiver, receiverId)).map((p) => p.amount);
    if (toThem.length) return { amount: Math.round(median(toThem) / RUPEE) * RUPEE || median(toThem), known: true };
    return { amount: history.length >= 3 ? median(history.map((p) => p.amount)) : null, known: false };
};

const distance = (a, b) => {
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        const next = [i];
        for (let j = 1; j <= b.length; j++) {
            next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
        row = next;
    }
    return row[b.length];
};

// Same first name, or full names within two letters of each other.
export const looksAlike = (a, b) => {
    const [x, y] = [a.trim().toLowerCase(), b.trim().toLowerCase()];
    return x.split(' ')[0] === y.split(' ')[0] || distance(x, y) <= 2;
};

// Someone with a similar name who gets paid more often than this person does.
export const likelyIntended = (history, receiver, people) => {
    const count = (id) => history.filter((p) => same(p.receiver, id)).length;
    const theirs = count(receiver._id);
    return people
        .filter((p) => !same(p._id, receiver._id) && looksAlike(p.fullname, receiver.fullname) && count(p._id) >= 2 && count(p._id) > theirs)
        .sort((a, b) => count(b._id) - count(a._id))[0] ?? null;
};

/**
 * Looks for signs of a slip before the money leaves.
 * history: earlier delivered payments by the same sender. people: everyone they have paid.
 */
export const slipCheck = ({ receiver, amount, balance, history, people, now = Date.now() }) => {
    const warnings = [];
    const name = receiver.fullname.split(' ')[0];
    const toThem = history.filter((p) => same(p.receiver, receiver._id));
    const usual = usualAmount(history, receiver._id);

    const twin = toThem.find((p) => p.amount === amount && now - new Date(p.createdAt) < 30 * MINUTE);
    if (twin) {
        const minutes = Math.max(1, Math.round((now - new Date(twin.createdAt)) / MINUTE));
        warnings.push({ code: 'twice', text: `You sent ${name} ${rupees(amount)} ${minutes === 1 ? 'a minute' : `${minutes} minutes`} ago. Is this a second payment?` });
    }

    const jump = usual.amount ? amount / usual.amount : 0;
    if (jump >= 5 && amount >= 1000 * RUPEE) {
        const about = usual.known ? `You usually send ${name} about ${rupees(usual.amount)}` : `Your payments are usually about ${rupees(usual.amount)}`;
        warnings.push({ code: 'amount', text: `${about}. This is ${rupees(amount)}${amount === usual.amount * 10 ? ', one zero more' : ''}.` });
    }

    const intended = likelyIntended(history, receiver, people);
    if (intended) {
        warnings.push({ code: 'name', text: `You often pay ${intended.fullname}. This is going to ${receiver.fullname}.`, instead: { id: String(intended._id), fullname: intended.fullname } });
    }

    if (!toThem.length && !warnings.length && amount >= 10000 * RUPEE) {
        warnings.push({ code: 'new', text: `This is your first payment to ${receiver.fullname}, and it's a large one.` });
    } else if (!warnings.length && amount >= 5000 * RUPEE && amount >= balance * 0.9) {
        warnings.push({ code: 'balance', text: `This leaves only ${rupees(Math.max(0, balance - amount))} in your balance.` });
    }

    return { warnings, usual: usual.known ? usual.amount : null, firstTime: !toThem.length };
};

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const ago = (ms) => {
    if (ms < MINUTE) return 'within a minute';
    if (ms < HOUR) return `after ${plural(Math.round(ms / MINUTE), 'minute')}`;
    if (ms < DAY) return `after ${plural(Math.round(ms / HOUR), 'hour')}`;
    return `after ${plural(Math.floor(ms / DAY), 'day')}`;
};

// Does the payment history back up the reason given? This is what stops people picking whichever reason scores best.
const evidence = ({ payment, receiver, reason, history, people }) => {
    const name = receiver.fullname.split(' ')[0];
    if (payment.request) return [0, `${name} asked for this money and you paid it`];

    const before = history.filter((p) => new Date(p.createdAt) < new Date(payment.createdAt));
    const toThem = before.filter((p) => same(p.receiver, receiver._id));

    if (reason === 'sent_twice') {
        // Either of the two can be taken back, but not both.
        const twins = history.filter((p) => same(p.receiver, receiver._id) && p.amount === payment.amount && p.status !== 'reversed');
        const gaps = twins.map((p) => Math.abs(new Date(payment.createdAt) - new Date(p.createdAt)));
        const gap = Math.min(...gaps);
        if (gap <= HOUR) return [1, `You sent ${name} the same amount twice within an hour`];
        if (gap <= DAY) return [0.75, `You sent ${name} the same amount twice within a day`];
        return [0.05, 'We found no matching payment within a day'];
    }

    if (reason === 'wrong_amount') {
        const usual = usualAmount(before, receiver._id);
        if (!usual.amount) return [0.45, 'There are no earlier payments to compare with'];
        const jump = payment.amount / usual.amount;
        const who = usual.known ? `you usually send ${name}` : 'you usually send';
        if (jump >= 5) return [1, `It is ${Math.round(jump)} times what ${who}`];
        if (jump >= 2) return [0.7, `It is about ${Math.round(jump * 10) / 10} times what ${who}`];
        return [0.15, `It is close to what ${who}`];
    }

    if (reason === 'wrong_person') {
        const intended = likelyIntended(before, receiver, people);
        if (intended) return [1, `You often pay ${intended.fullname}, whose name is similar`];
        // A QR code is scanned in front of the person being paid, so it rarely reaches a stranger by accident.
        if (payment.mode === 'qr') return [0.2, 'You scanned their QR code'];
        if (!toThem.length) return [0.9, `You had never paid ${name} before`];
        if (toThem.length < 3) return [0.45, `You had paid ${name} ${toThem.length === 1 ? 'once' : 'twice'} before`];
        return [0.1, `You had paid ${name} ${toThem.length} times before`];
    }

    return [0.2, "This reason can't be checked against your payments"];
};

/**
 * Scores how likely it is that a payment was an honest mistake, out of 100.
 *   30 speed     halves every 36 hours after the payment
 *   35 evidence  whether the history backs up the reason
 *   20 record    how often this person takes money back, with refused requests counting double
 *   15 amount    small amounts score high, falling to 0 at ₹1,00,000
 * requests: the sender's undo requests from the last 180 days.
 */
export const scoreUndo = ({ payment, receiver, reason, history, people, requests, now = Date.now() }) => {
    const waited = Math.max(0, now - new Date(payment.completedAt ?? payment.createdAt));
    const speed = 0.5 ** (waited / (36 * HOUR));

    const [proof, proofWhy] = evidence({ payment, receiver, reason, history, people });

    const refunds = requests.filter((r) => r.status === 'refunded').length;
    const refused = requests.filter((r) => r.status === 'refused').length;
    const record = clamp(1 - (3 * (refunds + 2 * refused)) / (history.length + 5));

    const size = clamp(1 - Math.log(Math.max(1, payment.amount / (500 * RUPEE))) / Math.log(200));

    const part = (key, label, value, outOf, why) => ({ key, label, points: Math.round(value * outOf), outOf, why });
    const parts = [
        part('speed', 'How soon you noticed', speed, 30, `You asked ${ago(waited)}`),
        part('evidence', 'What your payments show', proof, 35, proofWhy),
        part('record', 'Your undo record', record, 20, refunds + refused ? `${plural(refunds, 'refund')} in 6 months${refused ? `, ${refused} refused` : ''}` : 'No refunds in 6 months'),
        part('amount', 'Size of the payment', size, 15, `${rupees(payment.amount)} is ${size > 0.7 ? 'a small' : size > 0.35 ? 'a medium' : 'a large'} amount`),
    ];
    return { score: parts.reduce((sum, p) => sum + p.points, 0), parts };
};

// Decides who answers. An instant refund skips the receiver, so it needs proof, not just a high score:
// otherwise someone could pay a shop, leave with the goods and take the money back.
export const routeUndo = ({ score, parts, amount, waited, receiverBalance, instantThisMonth }) => {
    const proof = parts.find((p) => p.key === 'evidence').points;
    if (score < rules.receiverAt) return { route: 'review', why: 'The score is low, so our team looks at it first' };
    if (score < rules.instantAt) return { route: 'asked', why: 'They have 24 hours to reply' };
    if (proof < rules.instantProof) return { route: 'asked', why: "Your payments don't show that this was a mistake, so we ask them first" };
    if (waited > rules.instantWithin) return { route: 'asked', why: 'Refunds are only instant on the first day' };
    if (amount > rules.instantUpTo) return { route: 'asked', why: `Refunds above ${rupees(rules.instantUpTo)} are never automatic` };
    if (instantThisMonth >= rules.instantPerMonth) return { route: 'asked', why: `You have used your ${rules.instantPerMonth} instant refunds this month` };
    if (receiverBalance < amount) return { route: 'asked', why: "They don't have the full amount right now" };
    return { route: 'refunded', why: 'Your payments show this was a mistake' };
};
