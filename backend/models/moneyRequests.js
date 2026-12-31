import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const moneyRequestSchema = mongoose.Schema({
    from: { type: ObjectId, ref: 'User', required: true },
    to: { type: ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true, min: 1, validate: Number.isInteger },
    note: { type: String, default: '' },
    status: { type: String, enum: ['open', 'paid', 'declined', 'cancelled'], default: 'open' },
    // Requests made by splitting one bill share a group.
    group: ObjectId,
    transaction: { type: ObjectId, ref: 'Transactions' },
    sandbox: { type: ObjectId, default: null },
    expireAt: Date,
}, { timestamps: true });

moneyRequestSchema.index({ from: 1, createdAt: -1 });
moneyRequestSchema.index({ to: 1, status: 1, createdAt: -1 });
moneyRequestSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });

export const moneyrequestdb = mongoose.model('MoneyRequest', moneyRequestSchema);
