import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { notificationdb } from '../models/notifications.js';
import { reversaldb } from '../models/reversals.js';
import { transactiondb } from '../models/transactions.js';
import { userdb } from '../models/user.js';
import { createSandbox } from '../services/demo.js';
import { usualAmount } from '../services/insight.js';
import { historyOf } from '../services/payments.js';
import { settleDue } from '../services/settle.js';
import { peekSession } from '../middlewares/isLoggedIn.js';
import { AppError, catchAsync } from '../utils/appError.js';
import { uploadPhoto } from '../utils/cloudinary.js';
import getUri from '../utils/dataUri.js';
import { generateQRCode } from '../utils/generateQR.js';
import { clearSession, setSession } from '../utils/generateToken.js';
import { showMe, showPerson } from '../utils/present.js';
import { DAY, rules } from '../utils/rules.js';

const newAccountNumber = () => `5010${String(crypto.randomInt(1e8)).padStart(8, '0')}`;

export const userRegister = catchAsync(async (req, res) => {
    const { fullname, email, contact, password } = req.valid;
    const taken = await userdb.findOne({ sandbox: null, $or: [{ email }, { contact }] });
    if (taken) {
        const field = taken.email === email ? 'email' : 'contact';
        throw new AppError(409, `This ${field === 'email' ? 'email' : 'mobile number'} already has an account`, { field });
    }
    const user = await userdb.create({
        fullname, email, contact,
        password: await bcrypt.hash(password, 10),
        account_number: newAccountNumber(),
        balance: rules.startingBalance,
    });
    setSession(res, { id: user._id, role: 'user' });
    res.status(201).json({ message: 'Welcome to Payfikar', user: showMe(user), success: true });
});

export const userLogin = catchAsync(async (req, res) => {
    const user = await userdb.findOne({ email: req.valid.email, sandbox: null }).select('+password');
    if (!user || !(await bcrypt.compare(req.valid.password, user.password))) {
        throw new AppError(400, 'The email or password is wrong');
    }
    setSession(res, { id: user._id, role: 'user' });
    res.json({ message: 'Signed in', user: showMe(user), success: true });
});

export const startDemo = catchAsync(async (req, res) => {
    const { sandbox, user } = await createSandbox();
    setSession(res, { id: user._id, role: 'user', sandbox });
    res.status(201).json({ message: 'Demo ready', success: true });
});

// An id switches to that person. No id switches to the team.
export const switchDemoUser = catchAsync(async (req, res) => {
    const { id } = req.valid;
    if (id && !(await userdb.exists({ _id: id, sandbox: req.sandbox }))) throw new AppError(404, 'We could not find that person');
    setSession(res, { id: id ?? req.sandbox, role: id ? 'user' : 'admin', sandbox: req.sandbox });
    res.json({ message: 'Switched', success: true });
});

export const getDemoPeople = catchAsync(async (req, res) => {
    const people = await userdb.find({ sandbox: req.sandbox }).sort({ _id: 1 });
    res.json({ people: people.map(showPerson), success: true });
});

export const logoutUser = (req, res) => {
    clearSession(res);
    res.json({ message: 'Signed out', success: true });
};

// Tells the app who is signed in without treating "nobody" as an error.
export const getSession = (req, res) => {
    const session = peekSession(req);
    res.json({ role: session?.role ?? null, demo: Boolean(session?.sandbox), success: true });
};

export const getMe = catchAsync(async (req, res) => {
    await settleDue();
    const user = await userdb.findById(req.user._id);
    const [onHold] = await reversaldb.aggregate([
        { $match: { receiver: user._id, status: { $in: ['asked', 'review'] } } },
        { $group: { _id: null, total: { $sum: '$held' } } },
    ]);
    const unread = await notificationdb.countDocuments({ user: user._id, read: false });
    res.json({ user: { ...showMe(user), onHold: onHold?.total ?? 0, unread }, success: true });
});

export const updateProfile = catchAsync(async (req, res) => {
    req.user.set(req.valid);
    await req.user.save();
    res.json({ message: 'Saved', user: showMe(req.user), success: true });
});

export const updatePhoto = catchAsync(async (req, res) => {
    if (!req.file) throw new AppError(400, 'Choose a picture');
    req.user.photo = await uploadPhoto(getUri(req.file), req.user._id);
    await req.user.save();
    res.json({ message: 'Photo saved', user: showMe(req.user), success: true });
});

export const addPlayMoney = catchAsync(async (req, res) => {
    const user = await userdb.findOneAndUpdate(
        { _id: req.user._id, balance: { $lt: rules.topUpBelow } },
        { $inc: { balance: rules.topUp }, $set: { changedAt: new Date() } },
        { returnDocument: 'after' },
    );
    if (!user) throw new AppError(400, 'You can add play money when your balance is below ₹50,000');
    res.json({ message: '₹5,000 play money added', user: showMe(user), success: true });
});

export const getQR = (req, res) => {
    res.set('Cache-Control', 'private, no-store').type('svg');
    res.send(generateQRCode(req.user.account_number, req.valid.amount));
};

// Finds one person by their full mobile or account number. Partial numbers never match, so nobody can browse for people.
export const findPerson = catchAsync(async (req, res) => {
    const { q } = req.valid;
    const key = { 10: 'contact', 12: 'account_number' }[q.length];
    const person = key && (await userdb.findOne({ [key]: q, sandbox: req.user.sandbox, _id: { $ne: req.user._id } }));
    res.json({ person: person ? showPerson(person) : null, success: true });
});

// Everyone this person has paid or been paid by, most likely next payee first.
export const getPeople = catchAsync(async (req, res) => {
    const me = req.user._id;
    const { history } = await historyOf(me);
    const paidBy = await transactiondb.distinct('sender', { receiver: me, status: { $in: ['completed', 'reversed'] } });
    const ids = [...new Set([...history.map((p) => String(p.receiver)), ...paidBy.map(String)])];
    const people = await userdb.find({ _id: { $in: ids } });

    const ranked = people.map((person) => {
        const toThem = history.filter((p) => p.receiver.equals(person._id));
        // Each payment counts for less as it gets older, halving every 14 days.
        const rank = toThem.reduce((sum, p) => sum + 0.5 ** ((Date.now() - p.createdAt) / (14 * DAY)), 0);
        return { ...showPerson(person), rank, times: toThem.length, usual: toThem.length ? usualAmount(history, person._id).amount : null };
    });
    ranked.sort((a, b) => b.rank - a.rank);
    res.json({ people: ranked, success: true });
});

export const getNotifications = catchAsync(async (req, res) => {
    const list = await notificationdb.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30).lean();
    res.json({ notifications: list.map(({ _id, text, link, read, createdAt }) => ({ id: _id, text, link, read, createdAt })), success: true });
});

export const readNotifications = catchAsync(async (req, res) => {
    await notificationdb.updateMany({ user: req.user._id, read: false }, { read: true });
    res.json({ message: 'Marked as read', success: true });
});
