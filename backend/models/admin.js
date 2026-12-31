import mongoose from 'mongoose';

const adminSchema = mongoose.Schema({
    fullname: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, select: false },
}, { timestamps: true });

export const admindb = mongoose.model('Admin', adminSchema);
