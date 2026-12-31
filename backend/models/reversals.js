import mongoose from 'mongoose';
import { reasons } from '../utils/rules.js';

const { ObjectId } = mongoose.Schema.Types;

const reversalSchema = mongoose.Schema({
    transaction: { type: ObjectId, ref: 'Transactions', required: true, unique: true },
    sender: { type: ObjectId, ref: 'User', required: true },
    receiver: { type: ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true },
    reason: { type: String, enum: reasons, required: true },
    note: { type: String, default: '' },

    score: { type: Number, required: true },
    parts: [{ _id: false, key: String, label: String, points: Number, outOf: Number, why: String }],

    // asked: waiting for the receiver. review: waiting for the team.
    status: { type: String, enum: ['asked', 'review', 'refunded', 'refused', 'withdrawn'], required: true },
    // Money set aside from the receiver's balance while the request is open.
    held: { type: Number, default: 0 },
    refunded: { type: Number, default: 0 },
    respondBy: Date,
    reply: { answer: { type: String, enum: ['return', 'keep'] }, note: String, at: Date },
    decidedBy: { type: String, enum: ['score', 'receiver', 'no_reply', 'team'] },
    teamNote: String,
    processedBy: { type: ObjectId, ref: 'Admin' },
    decidedAt: Date,
    sandbox: { type: ObjectId, default: null },
    expireAt: Date,
}, { timestamps: true });

reversalSchema.index({ sender: 1, createdAt: -1 });
reversalSchema.index({ receiver: 1, createdAt: -1 });
reversalSchema.index({ status: 1, respondBy: 1 });
reversalSchema.index({ sandbox: 1, status: 1, createdAt: -1 });
reversalSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });

export const reversaldb = mongoose.model('Reversals', reversalSchema);
