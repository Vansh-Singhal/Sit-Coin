import { reversaldb } from '../models/reversals.js';
import { transactiondb } from '../models/transactions.js';
import { cancelHeld, checkPayment, pay } from '../services/payments.js';
import { AppError, catchAsync } from '../utils/appError.js';
import { showPayment } from '../utils/present.js';

const people = 'fullname contact photo';

// The receiver only ever sees payments that reached them.
const visibleTo = (id) => ({ $or: [{ sender: id }, { receiver: id, status: { $in: ['completed', 'reversed'] } }] });

const load = async (id, viewerId) => {
    const payment = await transactiondb.findOne({ _id: id, ...visibleTo(viewerId) }).populate('sender receiver', people);
    if (!payment) throw new AppError(404, 'We could not find that payment');
    return showPayment(payment, viewerId, await reversaldb.findOne({ transaction: id }));
};

export const checkTransfer = catchAsync(async (req, res) => {
    res.json({ ...(await checkPayment(req.user, req.valid)), success: true });
});

export const transferMoney = catchAsync(async (req, res) => {
    const payment = await pay(req.user, req.valid);
    res.status(201).json({ message: 'Payment sent', transaction: await load(payment._id, req.user._id), success: true });
});

export const cancelTransfer = catchAsync(async (req, res) => {
    await cancelHeld(req.user, req.params.id);
    res.json({ message: 'Payment cancelled', transaction: await load(req.params.id, req.user._id), success: true });
});

export const getUserTransactions = catchAsync(async (req, res) => {
    const me = req.user._id;
    const [payments, reversals] = await Promise.all([
        transactiondb.find(visibleTo(me)).populate('sender receiver', people).sort({ createdAt: -1 }).limit(500),
        reversaldb.find({ $or: [{ sender: me }, { receiver: me }] }),
    ]);
    const byPayment = new Map(reversals.map((r) => [String(r.transaction), r]));
    res.json({
        transactions: payments.map((p) => showPayment(p, me, byPayment.get(String(p._id)))),
        // Read before the payments, so the app never takes an older list for a newer one.
        changedAt: req.user.changedAt,
        success: true,
    });
});
