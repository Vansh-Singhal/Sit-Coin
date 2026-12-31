import { reversaldb } from '../models/reversals.js';
import { transactiondb } from '../models/transactions.js';
import { userdb } from '../models/user.js';
import { AppError } from '../utils/appError.js';
import { firstName, rupees } from '../utils/format.js';
import { DAY, reasons, rules } from '../utils/rules.js';
import { routeUndo, scoreUndo } from './insight.js';
import { give, inTransaction, notify, take, touch } from './ledger.js';
import { historyOf } from './payments.js';

const OPEN = ['asked', 'review'];

const loadCase = async (sender, transactionId) => {
    const payment = await transactiondb.findOne({ _id: transactionId, sender: sender._id }).populate('receiver');
    if (!payment) throw new AppError(404, 'We could not find that payment');
    if (payment.status !== 'completed') throw new AppError(409, "This payment can't be taken back");
    if (Date.now() - payment.completedAt > rules.undoWindow) throw new AppError(409, 'The 7 days to take this back are over');
    if (await reversaldb.exists({ transaction: payment._id })) throw new AppError(409, 'You already asked for this payment back');

    const requests = await reversaldb.find({ sender: sender._id, createdAt: { $gte: new Date(Date.now() - rules.recordWindow) } }).lean();
    const instantThisMonth = requests.filter((r) => r.decidedBy === 'score' && Date.now() - r.createdAt < 30 * DAY).length;
    const past = await historyOf(sender._id, payment._id);

    const judge = (reason) => {
        const result = scoreUndo({ payment, receiver: payment.receiver, reason, requests, ...past });
        return { ...result, ...routeUndo({ ...result, amount: payment.amount, waited: Date.now() - payment.completedAt, receiverBalance: payment.receiver.balance, instantThisMonth }) };
    };
    return { payment, judge };
};

// What would happen for each reason, so the app can show the outcome before anyone commits to it.
export const previewUndo = async (sender, transactionId) => {
    const { judge } = await loadCase(sender, transactionId);
    return Object.fromEntries(reasons.map((reason) => [reason, judge(reason)]));
};

// Moves the money back. Uses what was set aside first, then the receiver's balance, and never takes them below zero.
const refund = async (session, reversal, decidedBy, extra = {}) => {
    const { sender, receiver } = reversal;
    const missing = reversal.amount - reversal.held;
    let more = 0;
    if (missing > 0) {
        const now = await userdb.findById(receiver._id).session(session);
        more = Math.min(missing, now.balance);
        if (more > 0) await take(session, receiver._id, more);
    }
    const total = reversal.held + more;
    if (!total) throw new AppError(409, `${firstName(receiver)} has no money left to return`);

    await give(session, sender._id, total);
    await transactiondb.updateOne({ _id: reversal.transaction }, { status: 'reversed', refunded: total }, { session });
    reversal.set({ status: 'refunded', held: 0, refunded: total, decidedBy, decidedAt: new Date(), ...extra });
    await reversal.save({ session });
    await touch(session, receiver._id);

    const link = `/payments/${reversal.transaction}`;
    const part = total < reversal.amount ? ` of ${rupees(reversal.amount)}` : '';
    await notify(session, sender, `${rupees(total)}${part} came back from ${firstName(receiver)}`, link);
    if (decidedBy !== 'receiver') {
        const why = { score: 'was sent to you by mistake', no_reply: 'went back because you did not reply', team: 'was returned by our team' }[decidedBy];
        await notify(session, receiver, `${rupees(total)} from ${firstName(sender)} ${why}`, link);
    }
};

const release = async (session, reversal) => {
    if (reversal.held) await give(session, reversal.receiver._id, reversal.held);
    reversal.held = 0;
};

const sendToTeam = async (session, reversal) => {
    reversal.set({ status: 'review', respondBy: undefined });
    await reversal.save({ session });
    await touch(session, reversal.sender._id, reversal.receiver._id);
};

const loadOpen = async (session, filter, message = 'This request is already settled') => {
    const reversal = await reversaldb.findOne(filter).populate('sender receiver').session(session);
    if (!reversal) throw new AppError(404, 'We could not find that request');
    if (!OPEN.includes(reversal.status)) throw new AppError(409, message);
    return reversal;
};

export const requestUndo = async (sender, { transaction, reason, note }) => {
    const { payment, judge } = await loadCase(sender, transaction);
    const { score, parts, route } = judge(reason);
    const { receiver, amount } = payment;

    try {
        return await inTransaction(async (session) => {
            const current = await userdb.findById(receiver._id).session(session);
            const instant = route === 'refunded' && current.balance >= amount;
            // Set the money aside so it can't be spent meanwhile. A low score is not strong enough to freeze someone's money.
            const held = instant || route === 'review' ? 0 : Math.min(current.balance, amount);
            if (held) await take(session, receiver._id, held);

            const status = route === 'review' ? 'review' : 'asked';
            const reversal = new reversaldb({
                transaction: payment._id, sender: sender._id, receiver: receiver._id, amount, reason, note, score, parts, status, held,
                respondBy: status === 'asked' ? new Date(Date.now() + rules.answerWithin) : undefined,
                sandbox: sender.sandbox, expireAt: sender.expireAt,
            });
            await reversal.save({ session });
            reversal.sender = sender;
            reversal.receiver = receiver;

            if (instant) {
                await refund(session, reversal, 'score');
            } else {
                await notify(session, receiver, `${firstName(sender)} says ${rupees(amount)} was a mistake. Can you return it?`, `/payments/${payment._id}`);
                await touch(session, sender._id);
            }
            return reversal;
        });
    } catch (error) {
        if (error.code === 11000) throw new AppError(409, 'You already asked for this payment back');
        throw error;
    }
};

export const replyToUndo = (receiver, id, { answer, note }) =>
    inTransaction(async (session) => {
        const reversal = await loadOpen(session, { _id: id, receiver: receiver._id });
        if (reversal.reply?.answer) throw new AppError(409, 'You already answered this');
        reversal.reply = { answer, note, at: new Date() };
        if (answer === 'return') {
            const available = receiver.balance + reversal.held;
            if (available < reversal.amount) throw new AppError(400, `You need ${rupees(reversal.amount)} to return this and have ${rupees(available)}`);
            await refund(session, reversal, 'receiver');
        } else {
            await sendToTeam(session, reversal);
            await notify(session, reversal.sender, `${firstName(receiver)} says the ${rupees(reversal.amount)} was not a mistake. Our team will decide`, `/payments/${reversal.transaction}`);
        }
        return reversal;
    });

export const withdrawUndo = (sender, id) =>
    inTransaction(async (session) => {
        const reversal = await loadOpen(session, { _id: id, sender: sender._id });
        await release(session, reversal);
        reversal.set({ status: 'withdrawn', decidedAt: new Date(), respondBy: undefined });
        await reversal.save({ session });
        await touch(session, sender._id);
        await notify(session, reversal.receiver, `${firstName(sender)} no longer needs the ${rupees(reversal.amount)} back`, `/payments/${reversal.transaction}`);
        return reversal;
    });

export const decideUndo = (admin, id, { decision, note }) =>
    inTransaction(async (session) => {
        const reversal = await loadOpen(session, { _id: id, sandbox: admin.sandbox });
        if (reversal.status !== 'review') throw new AppError(409, `Still waiting for ${firstName(reversal.receiver)} to reply`);
        const extra = { teamNote: note, processedBy: admin.sandbox ? undefined : admin.id };
        if (decision === 'refund') {
            await refund(session, reversal, 'team', extra);
        } else {
            await release(session, reversal);
            reversal.set({ status: 'refused', decidedBy: 'team', decidedAt: new Date(), ...extra });
            await reversal.save({ session });
            const link = `/payments/${reversal.transaction}`;
            await notify(session, reversal.sender, `Our team did not refund your ${rupees(reversal.amount)} to ${firstName(reversal.receiver)}`, link);
            await notify(session, reversal.receiver, `You keep the ${rupees(reversal.amount)} from ${firstName(reversal.sender)}`, link);
        }
        return reversal;
    });

// No reply in time: small and convincing requests are refunded, everything else goes to the team.
export const settleUnanswered = (id) =>
    inTransaction(async (session) => {
        const reversal = await reversaldb.findOne({ _id: id, status: 'asked', respondBy: { $lte: new Date() } }).populate('sender receiver').session(session);
        if (!reversal) return;
        if (reversal.amount <= rules.instantUpTo && reversal.held === reversal.amount) await refund(session, reversal, 'no_reply');
        else await sendToTeam(session, reversal);
    });
