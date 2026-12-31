import mongoose from 'mongoose';

const userSchema = mongoose.Schema({
    fullname: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    contact: { type: String, required: true, unique: true },
    account_number: { type: String, required: true, unique: true },
    password: { type: String, required: true, select: false },
    photo: { type: String, default: '' },
    balance: { type: Number, required: true, min: 0, validate: Number.isInteger },
    blocked: { type: Boolean, default: false },
    // Moves forward whenever something this person can see has changed, so the app knows when to refetch.
    changedAt: { type: Date, default: Date.now },
}, { timestamps: true });

export const userdb = mongoose.model('User', userSchema);
