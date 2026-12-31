import crypto from 'crypto';
import mongoose from 'mongoose';
import { moneyrequestdb } from '../models/moneyRequests.js';
import { notificationdb } from '../models/notifications.js';
import { reversaldb } from '../models/reversals.js';
import { transactiondb } from '../models/transactions.js';
import { userdb } from '../models/user.js';
import { DAY, HOUR, MINUTE, RUPEE, rules } from '../utils/rules.js';
import { scoreUndo } from './insight.js';

const people = {
    aarav: ['Aarav Nair', 24850],
    kabir: ['Kabir Mehta', 18200],
    priya: ['Priya Sharma', 9400],
    shah: ['Priya Shah', 6150],
    ananya: ['Ananya Rao', 12700],
    rohan: ['Rohan Das', 96300],
    meera: ['Meera Iyer', 7300],
};

// from, to, rupees, age, mode, note
const payments = [
    ['aarav', 'shah', 1800, 12 * MINUTE, 'contact', 'Groceries'],
    ['ananya', 'aarav', 750, 5 * HOUR, 'contact', ''],
    ['aarav', 'priya', 2000, 2 * DAY, 'contact', 'Dinner on Saturday'],
    ['kabir', 'aarav', 6400, 3 * DAY, 'bank', 'Trip share'],
    ['aarav', 'rohan', 42000, 4 * DAY, 'bank', 'Flat deposit'],
    ['aarav', 'kabir', 500, 6 * DAY, 'qr', 'Football'],
    ['aarav', 'priya', 1750, 9 * DAY, 'contact', 'Groceries'],
    ['aarav', 'kabir', 500, 13 * DAY, 'contact', 'Football'],
    ['meera', 'aarav', 1500, 16 * DAY, 'qr', 'Concert ticket'],
    ['aarav', 'meera', 640, 18 * DAY, 'qr', 'Books'],
    ['aarav', 'kabir', 450, 20 * DAY, 'contact', 'Football'],
    ['aarav', 'priya', 1900, 26 * DAY, 'contact', 'Groceries'],
    ['aarav', 'ananya', 1120, 31 * DAY, 'bank', ''],
    ['aarav', 'kabir', 500, 34 * DAY, 'contact', 'Football'],
    ['aarav', 'priya', 2100, 38 * DAY, 'contact', 'Groceries'],
    ['rohan', 'ananya', 38000, 6 * DAY, 'bank', 'Laptop'],
];

// Builds one visitor's private set of sample people and payments. MongoDB deletes it a day later.
export const createSandbox = async () => {
    const sandbox = new mongoose.Types.ObjectId();
    const expireAt = new Date(Date.now() + DAY);
    const common = { sandbox, expireAt };

    const users = Object.fromEntries(
        Object.entries(people).map(([key, [fullname, balance]], i) => [key, {
            _id: new mongoose.Types.ObjectId(),
            fullname,
            email: `${fullname.toLowerCase().replace(' ', '.')}@example.com`,
            contact: `98765555${String(i + 1).padStart(2, '0')}`,
            account_number: `50100055${String(5201 + i)}`,
            password: 'demo accounts have no password',
            balance: balance * RUPEE,
            ...common,
        }]),
    );
    await userdb.insertMany(Object.values(users));

    const records = payments.map(([from, to, amount, age, mode, note]) => {
        const at = new Date(Date.now() - age);
        return {
            _id: new mongoose.Types.ObjectId(),
            sender: users[from]._id, receiver: users[to]._id,
            amount: amount * RUPEE, mode, note, status: 'completed',
            createdAt: at, updatedAt: at, completedAt: at,
            clientKey: crypto.randomUUID(), ...common,
        };
    });

    const between = (from, to) => records.find((p) => p.sender === users[from]._id && p.receiver === users[to]._id);
    const undo = (from, to, reason, asked, fields) => {
        const payment = between(from, to);
        const history = records.filter((p) => p.sender === payment.sender && p !== payment);
        const at = new Date(Date.now() - asked);
        const { score, parts } = scoreUndo({ payment, receiver: users[to], reason, history, people: Object.values(users), requests: [], now: +at });
        return {
            transaction: payment._id, sender: payment.sender, receiver: payment.receiver,
            amount: payment.amount, reason, score, parts, createdAt: at, updatedAt: at, ...fields, ...common,
        };
    };

    const returned = between('aarav', 'meera');
    Object.assign(returned, { status: 'reversed', refunded: returned.amount });
    const held = between('ananya', 'aarav').amount;
    await userdb.updateOne({ _id: users.aarav._id }, { $inc: { balance: -held } });

    await transactiondb.insertMany(records);
    await reversaldb.insertMany([
        undo('ananya', 'aarav', 'wrong_person', HOUR, { status: 'asked', held, note: 'Meant for my brother Arav, sorry!', respondBy: new Date(Date.now() - HOUR + rules.answerWithin) }),
        undo('rohan', 'ananya', 'other', 3 * HOUR, { status: 'review', note: 'The laptop has a scratch', reply: { answer: 'keep', note: 'He checked it before paying', at: new Date(Date.now() - 2 * HOUR) } }),
        undo('aarav', 'meera', 'wrong_amount', 18 * DAY - 10 * MINUTE, { status: 'refunded', refunded: returned.amount, decidedBy: 'receiver', decidedAt: new Date(Date.now() - 18 * DAY + 20 * MINUTE) }),
    ]);
    await moneyrequestdb.insertMany([
        { from: users.meera._id, to: users.aarav._id, amount: 450 * RUPEE, note: 'Cab from the airport', ...common },
    ]);
    await notificationdb.insertMany([
        { user: users.aarav._id, text: 'Ananya says ₹750 was a mistake. Can you return it?', link: `/payments/${between('ananya', 'aarav')._id}`, expireAt },
        { user: users.aarav._id, text: 'Meera asked you for ₹450', link: '/home', expireAt },
    ]);
    return { sandbox, user: users.aarav };
};
