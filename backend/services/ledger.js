import mongoose from 'mongoose';
import { userdb } from '../models/user.js';
import { notificationdb } from '../models/notifications.js';
import { AppError } from '../utils/appError.js';

// Runs every step or none of them. MongoDB retries the whole function if two payments touch the same person.
export const inTransaction = (work) => mongoose.connection.transaction(work);

// Takes money only if the balance covers it, in one step, so two payments can't spend the same rupee.
export const take = async (session, userId, amount, message = "You don't have enough balance") => {
    const user = await userdb.findOneAndUpdate(
        { _id: userId, balance: { $gte: amount } },
        { $inc: { balance: -amount }, $set: { changedAt: new Date() } },
        { session, returnDocument: 'after' },
    );
    if (!user) throw new AppError(400, message);
    return user;
};

export const give = (session, userId, amount) =>
    userdb.updateOne({ _id: userId }, { $inc: { balance: amount }, $set: { changedAt: new Date() } }, { session });

export const touch = (session, ...userIds) =>
    userdb.updateMany({ _id: { $in: userIds } }, { $set: { changedAt: new Date() } }, { session });

export const notify = async (session, user, text, link = '') => {
    await notificationdb.create([{ user: user._id, text, link, expireAt: user.expireAt }], { session });
    await touch(session, user._id);
};
