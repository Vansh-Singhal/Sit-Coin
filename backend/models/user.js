import mongoose from 'mongoose';

const userSchema = mongoose.Schema({
    fullname: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true },
    contact: { type: String, required: true },
    account_number: { type: String, required: true },
    password: { type: String, required: true, select: false },
    photo: { type: String, default: '' },
    balance: { type: Number, required: true, min: 0, validate: Number.isInteger },
    blocked: { type: Boolean, default: false },
    // Moves forward whenever something this person can see has changed, so the app knows when to refetch.
    changedAt: { type: Date, default: Date.now },
    // Demo accounts belong to a sandbox and are removed with it. Real accounts have null.
    sandbox: { type: mongoose.Schema.Types.ObjectId, default: null },
    expireAt: Date,
}, { timestamps: true });

userSchema.index({ sandbox: 1, email: 1 }, { unique: true });
userSchema.index({ sandbox: 1, contact: 1 }, { unique: true });
userSchema.index({ sandbox: 1, account_number: 1 }, { unique: true });
userSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });

export const userdb = mongoose.model('User', userSchema);
