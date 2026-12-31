import { transactiondb } from '../models/transactions.js';
import { moneyrequestdb } from '../models/moneyRequests.js';
import { userdb } from '../models/user.js';
import { AppError } from '../utils/appError.js';
import { firstName, rupees } from '../utils/format.js';
import { DAY, rules } from '../utils/rules.js';
import { give, inTransaction, notify, take, touch } from './ledger.js';
import { slipCheck } from './insight.js';

const DELIVERED = ['completed', 'reversed'];

// The sender's delivered payments, newest first.
export const paymentsBy = (senderId, exceptId = null) =>
    transactiondb
        .find({ sender: senderId, status: { $in: DELIVERED }, _id: { $ne: exceptId } })
        .select('receiver amount createdAt status')
        .sort({ createdAt: -1 })
        .limit(300)
        .lean();

// The same payments and the people they went to.
export const historyOf = async (senderId, exceptId = null) => {
    const history = await paymentsBy(senderId, exceptId);
    const people = await userdb.find({ _id: { $in: history.map((p) => p.receiver) } }).select('fullname').lean();
    return { history, people };
};

const findReceiver = async (sender, receiverId) => {
    if (sender._id.equals(receiverId)) throw new AppError(400, "You can't send money to yourself");
    const receiver = await userdb.findById(receiverId);
    if (!receiver) throw new AppError(404, 'We could not find that person');
    return receiver;
};

export const checkPayment = async (sender, { receiver: receiverId, amount }) => {
    const receiver = await findReceiver(sender, receiverId);
    return slipCheck({ receiver, amount, balance: sender.balance, ...(await historyOf(sender._id)) });
};

const deliver = async (session, payment, sender, receiver) => {
    await give(session, receiver._id, payment.amount);
    await notify(session, receiver, `${firstName(sender)} sent you ${rupees(payment.amount)}`, `/payments/${payment._id}`);
    if (payment.request) {
        await moneyrequestdb.updateOne({ _id: payment.request }, { status: 'paid', transaction: payment._id }, { session });
    }
};

export const pay = async (sender, { receiver: receiverId, amount, note, mode, clientKey, confirmed, request: requestId }) => {
    const earlier = await transactiondb.findOne({ sender: sender._id, clientKey });
    if (earlier) return earlier;

    if (sender.blocked) throw new AppError(403, 'Sending is blocked on your account. Please contact our team');
    const receiver = await findReceiver(sender, receiverId);

    if (requestId) {
        const asked = await moneyrequestdb.findOne({ _id: requestId, to: sender._id, from: receiver._id, status: 'open' });
        if (!asked) throw new AppError(409, 'This money request is no longer open');
        if (asked.amount !== amount) throw new AppError(400, `They asked for ${rupees(asked.amount)}`);
    }

    const record = { sender: sender._id, receiver: receiver._id, amount, note, mode, clientKey, request: requestId };
    if (sender.balance < amount) {
        await transactiondb.create({ ...record, status: 'failed', request: undefined });
        await touch(undefined, sender._id);
        throw new AppError(400, `That's more than your ${rupees(sender.balance)} balance`);
    }

    // Someone asked for this exact amount, so there is nothing to double-check.
    const { warnings } = requestId ? { warnings: [] } : slipCheck({ receiver, amount, balance: sender.balance, ...(await historyOf(sender._id)) });
    if (warnings.length && !confirmed) throw new AppError(409, 'Please check this payment', { warnings });

    try {
        return await inTransaction(async (session) => {
            await take(session, sender._id, amount);
            const [today] = await transactiondb.aggregate([
                { $match: { sender: sender._id, status: { $in: ['held', ...DELIVERED] }, createdAt: { $gte: new Date(Date.now() - DAY) } } },
                { $group: { _id: null, total: { $sum: '$amount' } } },
            ]).session(session);
            if ((today?.total ?? 0) + amount > rules.dailyLimit) throw new AppError(400, `You can send up to ${rupees(rules.dailyLimit)} a day`);

            const now = new Date();
            const timing = warnings.length ? { status: 'held', releaseAt: new Date(+now + rules.holdFor) } : { status: 'completed', completedAt: now };
            const [payment] = await transactiondb.create([{ ...record, ...timing }], { session });
            if (requestId) {
                // Claims the request, so it can't be paid twice from two devices.
                const claimed = await moneyrequestdb.updateOne({ _id: requestId, status: 'open' }, { status: 'paid' }, { session });
                if (!claimed.modifiedCount) throw new AppError(409, 'This money request is no longer open');
            }
            if (payment.status === 'completed') await deliver(session, payment, sender, receiver);
            return payment;
        });
    } catch (error) {
        // Two identical taps raced each other. The first one won, so return its payment.
        if (error.code === 11000) return transactiondb.findOne({ sender: sender._id, clientKey });
        throw error;
    }
};

export const cancelHeld = (sender, id) =>
    inTransaction(async (session) => {
        const payment = await transactiondb.findOneAndUpdate(
            { _id: id, sender: sender._id, status: 'held', releaseAt: { $gt: new Date() } },
            { status: 'cancelled' },
            { session, returnDocument: 'after' },
        );
        if (!payment) throw new AppError(409, 'This payment has already left');
        await give(session, sender._id, payment.amount);
        return payment;
    });

export const releaseHeld = (id) =>
    inTransaction(async (session) => {
        const payment = await transactiondb.findOneAndUpdate(
            { _id: id, status: 'held', releaseAt: { $lte: new Date() } },
            { status: 'completed', completedAt: new Date() },
            { session, returnDocument: 'after' },
        ).populate('sender receiver');
        if (!payment) return;
        await deliver(session, payment, payment.sender, payment.receiver);
        await touch(session, payment.sender._id);
    });
