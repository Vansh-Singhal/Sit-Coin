import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const transactionSchema = mongoose.Schema({
    sender: { type: ObjectId, ref: 'User', required: true },
    receiver: { type: ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true, min: 1, validate: Number.isInteger },
    mode: { type: String, enum: ['qr', 'contact', 'bank'], required: true },
    note: { type: String, default: '' },
    // held: left the sender's balance but not delivered yet, so it can still be cancelled.
    status: { type: String, enum: ['held', 'completed', 'cancelled', 'failed', 'reversed'], required: true },
    releaseAt: Date,
    completedAt: Date,
    refunded: { type: Number, default: 0 },
    // The money request this payment answered, if any.
    request: { type: ObjectId, ref: 'MoneyRequest' },
    // Sent by the app with every payment, so a double tap or a retry can't pay twice.
    clientKey: { type: String, required: true },
    sandbox: { type: ObjectId, default: null },
    expireAt: Date,
}, { timestamps: true });

transactionSchema.index({ sender: 1, clientKey: 1 }, { unique: true });
transactionSchema.index({ sender: 1, createdAt: -1 });
transactionSchema.index({ receiver: 1, createdAt: -1 });
transactionSchema.index({ status: 1, releaseAt: 1 });
transactionSchema.index({ sandbox: 1, createdAt: -1 });
transactionSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });

export const transactiondb = mongoose.model('Transactions', transactionSchema);
