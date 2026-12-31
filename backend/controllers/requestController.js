import mongoose from 'mongoose';
import { moneyrequestdb } from '../models/moneyRequests.js';
import { userdb } from '../models/user.js';
import { inTransaction, notify, touch } from '../services/ledger.js';
import { AppError, catchAsync } from '../utils/appError.js';
import { firstName, rupees } from '../utils/format.js';
import { showRequest } from '../utils/present.js';

// Splits a bill between the people asked and the person asking. Leftover paise stay with the person asking.
const share = (total, others) => Math.floor(total / (others + 1));

export const createRequests = catchAsync(async (req, res) => {
    const { amount, note, split } = req.valid;
    const ids = [...new Set(req.valid.people)].filter((id) => !req.user._id.equals(id));
    const people = await userdb.find({ _id: { $in: ids }, sandbox: req.user.sandbox });
    if (!people.length || people.length !== ids.length) throw new AppError(404, 'We could not find that person');
    const each = split ? share(amount, people.length) : amount;
    if (!each) throw new AppError(400, 'That amount is too small to split');

    await inTransaction(async (session) => {
        const group = new mongoose.Types.ObjectId();
        await moneyrequestdb.create(
            people.map((person) => ({ from: req.user._id, to: person._id, amount: each, note, group, sandbox: req.user.sandbox, expireAt: req.user.expireAt })),
            { session, ordered: true },
        );
        for (const person of people) {
            await notify(session, person, `${firstName(req.user)} asked you for ${rupees(each)}${note ? ` (${note})` : ''}`, '/home');
        }
        await touch(session, req.user._id);
    });
    res.status(201).json({ message: people.length > 1 ? `Asked ${people.length} people for ${rupees(each)} each` : `Asked ${firstName(people[0])} for ${rupees(each)}`, success: true });
});

export const getRequests = catchAsync(async (req, res) => {
    const me = req.user._id;
    const requests = await moneyrequestdb.find({ $or: [{ from: me }, { to: me }] }).populate('from to', 'fullname contact photo').sort({ createdAt: -1 }).limit(100);
    res.json({ requests: requests.map((r) => showRequest(r, me)), success: true });
});

const close = (role, status, message, note) =>
    catchAsync(async (req, res) => {
        await inTransaction(async (session) => {
            const request = await moneyrequestdb.findOneAndUpdate({ _id: req.params.id, [role]: req.user._id, status: 'open' }, { status }, { session, returnDocument: 'after' }).populate('from to');
            if (!request) throw new AppError(409, 'This request is no longer open');
            await notify(session, role === 'to' ? request.from : request.to, note(request), '/home');
            await touch(session, req.user._id);
        });
        res.json({ message, success: true });
    });

export const declineRequest = close('to', 'declined', 'Request declined', (r) => `${firstName(r.to)} declined your request for ${rupees(r.amount)}`);
export const cancelRequest = close('from', 'cancelled', 'Request cancelled', (r) => `${firstName(r.from)} no longer needs ${rupees(r.amount)}`);
