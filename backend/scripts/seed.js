// Fills a database with people and payments to start from: npm run seed
//
// A development database, named for it like payfikar_dev, is emptied first. Any other one must already be empty, so this
// can never delete live data. npm run seed:live uses the settings in .env.production.
// SEED_PASSWORD becomes the password of every account it adds, the team account included.
import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import connectdb from '../config/mongoose-connection.js';
import { isDevDatabase } from '../config/settings.js';
import { admindb } from '../models/admin.js';
import { moneyrequestdb } from '../models/moneyRequests.js';
import { notificationdb } from '../models/notifications.js';
import { reversaldb } from '../models/reversals.js';
import { transactiondb } from '../models/transactions.js';
import { userdb } from '../models/user.js';
import { scoreUndo } from '../services/insight.js';
import { firstName, rupees } from '../utils/format.js';
import { DAY, HOUR, RUPEE } from '../utils/rules.js';
import * as data from './people.js';

const id = () => new mongoose.Types.ObjectId();
const same = (a, b) => String(a) === String(b);

const build = (password, now) => {
    const moved = Math.floor((now - new Date(`${data.END}+05:30`)) / DAY) * DAY;
    const at = (time) => new Date(+new Date(`${time}+05:30`) + moved);

    const users = data.people.map(([key, fullname, contact, balance, joined], i) => ({
        _id: id(), key, fullname, contact, password,
        email: `${fullname.toLowerCase().replace(' ', '.')}@payfikar.in`,
        account_number: `5010${String((48213907 + i * 6180339) % 1e8).padStart(8, '0')}`,
        balance: balance * RUPEE, createdAt: at(joined), updatedAt: at(joined), changedAt: new Date(now),
    }));
    const person = (key) => users.find((u) => u.key === key);
    const team = { _id: id(), fullname: 'Riya Kapoor', email: 'team@payfikar.in', password };

    const payments = data.payments.map(([from, to, amount, when, mode, note], i) => ({
        _id: id(), sender: person(from)._id, receiver: person(to)._id, amount: amount * RUPEE, mode, note,
        status: 'completed', refunded: 0, clientKey: `first-${i}`, completedAt: at(when), createdAt: at(when), updatedAt: at(when),
    }));
    const payment = (from, to, amount) => payments.find((p) => same(p.sender, person(from)._id) && same(p.receiver, person(to)._id) && p.amount === amount * RUPEE);

    const undos = [];
    for (const [from, to, amount, reason, when, { reply, decidedAt, ...rest }] of data.undos) {
        const paid = payment(from, to, amount);
        const asked = at(when);
        // Scored the way the app would have at that moment.
        const { score, parts } = scoreUndo({
            payment: paid, receiver: person(to), reason, people: users, now: +asked,
            history: payments.filter((p) => same(p.sender, paid.sender) && p !== paid && p.createdAt < asked),
            requests: undos.filter((u) => same(u.sender, paid.sender) && u.createdAt < asked),
        });
        const back = rest.status === 'refunded' ? paid.amount : 0;
        if (back) Object.assign(paid, { status: 'reversed', refunded: back });
        undos.push({
            _id: id(), transaction: paid._id, sender: paid.sender, receiver: paid.receiver, amount: paid.amount, reason, score, parts, ...rest,
            held: rest.status === 'asked' ? paid.amount : 0, refunded: back,
            ...(rest.status === 'asked' && { respondBy: new Date(Math.max(+asked + DAY, now + 12 * HOUR)) }),
            ...(reply && { reply: { answer: reply[0], note: reply[1], at: at(reply[2]) } }),
            ...(decidedAt && { decidedAt: at(decidedAt) }),
            ...(rest.decidedBy === 'team' && { processedBy: team._id }),
            createdAt: asked, updatedAt: at(decidedAt ?? reply?.[2] ?? when),
        });
    }

    const requests = data.requests.map(([from, to, amount, note, when, status]) => ({ from: person(from)._id, to: person(to)._id, amount: amount * RUPEE, note, status, createdAt: at(when), updatedAt: at(when) }));

    // What people would have been told in the last days.
    const named = (who) => firstName(users.find((u) => same(u._id, who)));
    const notice = (user, text, link, createdAt) => ({ user, text, link, read: now - createdAt > 2 * DAY, createdAt, updatedAt: createdAt });
    const recent = (list) => list.filter((x) => now - x.createdAt < 7 * DAY);
    const notices = [
        ...recent(payments).map((p) => notice(p.receiver, `${named(p.sender)} sent you ${rupees(p.amount)}`, `/payments/${p._id}`, p.createdAt)),
        ...recent(undos).filter((u) => u.status === 'asked').map((u) => notice(u.receiver, `${named(u.sender)} says ${rupees(u.amount)} was a mistake. Can you return it?`, `/payments/${u.transaction}`, u.createdAt)),
        ...recent(requests).map((r) => notice(r.to, `${named(r.from)} asked you for ${rupees(r.amount)} (${r.note})`, '/home', r.createdAt)),
    ];
    return [[userdb, users], [admindb, [team]], [transactiondb, payments], [reversaldb, undos], [moneyrequestdb, requests], [notificationdb, notices]];
};

// Needs an open connection. Returns how many of each it added.
export const seed = async (password, now = Date.now()) => {
    if (!(password?.length >= 12)) throw new Error('Set SEED_PASSWORD to a private password of at least 12 characters.');
    const { name } = mongoose.connection;
    const sets = build(await bcrypt.hash(password, 10), now);
    for (const [model] of sets) {
        if (isDevDatabase(name)) await model.deleteMany({});
        else if (await model.exists({})) throw new Error(`"${name}" already has data, so nothing was added.`);
    }
    // All of it or none of it.
    await mongoose.connection.transaction(async (session) => {
        for (const [model, rows] of sets) await model.insertMany(rows, { session, timestamps: false });
    });
    return Object.fromEntries(sets.map(([model, rows]) => [model.modelName, rows.length]));
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    try {
        await connectdb();
        console.log(`Filled "${mongoose.connection.name}":`, await seed(process.env.SEED_PASSWORD));
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
    await mongoose.disconnect();
}
