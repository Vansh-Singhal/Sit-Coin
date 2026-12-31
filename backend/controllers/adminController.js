import bcrypt from 'bcrypt';
import { admindb } from '../models/admin.js';
import { reversaldb } from '../models/reversals.js';
import { transactiondb } from '../models/transactions.js';
import { userdb } from '../models/user.js';
import { settleDue } from '../services/settle.js';
import { decideUndo } from '../services/undo.js';
import { AppError, catchAsync } from '../utils/appError.js';
import { setSession } from '../utils/generateToken.js';
import { showPerson, showReversal } from '../utils/present.js';

const people = 'fullname contact photo';

export const loginAdmin = catchAsync(async (req, res) => {
    const admin = await admindb.findOne({ email: req.valid.email }).select('+password');
    if (!admin || !(await bcrypt.compare(req.valid.password, admin.password))) throw new AppError(400, 'The email or password is wrong');
    setSession(res, { id: admin._id, role: 'admin' });
    res.json({ message: 'Signed in', success: true });
});

export const getAdmin = catchAsync(async (req, res) => {
    const admin = req.admin.sandbox ? { fullname: 'Demo team' } : await admindb.findById(req.admin.id);
    res.json({ admin: { fullname: admin.fullname, demo: Boolean(req.admin.sandbox) }, success: true });
});

// Everything a reviewer needs to be fair to both sides.
export const getAllReversals = catchAsync(async (req, res) => {
    await settleDue();
    const list = await reversaldb.find({ sandbox: req.admin.sandbox }).populate('sender receiver', `${people} balance`).populate('transaction').sort({ createdAt: -1 }).limit(300);
    res.json({
        reversals: list.map((r) => ({
            ...showReversal(r),
            sender: showPerson(r.sender),
            receiver: showPerson(r.receiver),
            // What a refund would really bring back: it never takes the receiver below zero.
            available: Math.min(r.amount, r.held + r.receiver.balance),
            payment: { note: r.transaction.note, mode: r.transaction.mode, createdAt: r.transaction.createdAt },
        })),
        success: true,
    });
});

export const decideReversal = catchAsync(async (req, res) => {
    const reversal = await decideUndo(req.admin, req.params.id, req.valid);
    res.json({ message: reversal.status === 'refunded' ? 'Refund sent' : 'Request refused', success: true });
});

export const getAllUsers = catchAsync(async (req, res) => {
    const users = await userdb.find({ sandbox: req.admin.sandbox }).sort({ createdAt: -1, _id: 1 }).limit(500);
    const counts = await reversaldb.aggregate([
        { $match: { sender: { $in: users.map((u) => u._id) } } },
        { $group: { _id: '$sender', asked: { $sum: 1 }, refused: { $sum: { $cond: [{ $eq: ['$status', 'refused'] }, 1, 0] } } } },
    ]);
    const byUser = new Map(counts.map((c) => [String(c._id), c]));
    res.json({
        users: users.map((u) => ({ ...showPerson(u), blocked: u.blocked, joined: u.createdAt, asked: byUser.get(String(u._id))?.asked ?? 0, refused: byUser.get(String(u._id))?.refused ?? 0 })),
        success: true,
    });
});

export const blockUser = catchAsync(async (req, res) => {
    const user = await userdb.findOneAndUpdate({ _id: req.params.id, sandbox: req.admin.sandbox }, { blocked: req.valid.blocked, changedAt: new Date() }, { returnDocument: 'after' });
    if (!user) throw new AppError(404, 'We could not find that person');
    res.json({ message: user.blocked ? `${user.fullname} can't send money now` : `${user.fullname} can send money again`, success: true });
});

export const getSummary = catchAsync(async (req, res) => {
    const { sandbox } = req.admin;
    const [groups, [sent], stopped] = await Promise.all([
        reversaldb.aggregate([{ $match: { sandbox } }, { $group: { _id: { status: '$status', by: '$decidedBy' }, count: { $sum: 1 }, amount: { $sum: '$amount' }, refunded: { $sum: '$refunded' } } }]),
        transactiondb.aggregate([{ $match: { sandbox, status: { $in: ['completed', 'reversed'] } } }, { $group: { _id: null, count: { $sum: 1 }, amount: { $sum: '$amount' } } }]),
        transactiondb.countDocuments({ sandbox, status: 'cancelled' }),
    ]);
    const sum = (test, key = 'count') => groups.filter((g) => test(g._id)).reduce((total, g) => total + g[key], 0);
    res.json({
        summary: {
            payments: sent?.count ?? 0,
            moved: sent?.amount ?? 0,
            returned: sum((g) => g.status === 'refunded', 'refunded'),
            waiting: sum((g) => ['asked', 'review'].includes(g.status), 'amount'),
            stopped,
            outcomes: {
                instant: sum((g) => g.by === 'score'),
                receiver: sum((g) => g.by === 'receiver' || g.by === 'no_reply'),
                team: sum((g) => g.by === 'team' && g.status === 'refunded'),
                refused: sum((g) => g.status === 'refused'),
                open: sum((g) => ['asked', 'review'].includes(g.status)),
            },
        },
        success: true,
    });
});
