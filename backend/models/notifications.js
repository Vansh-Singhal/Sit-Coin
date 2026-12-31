import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const notificationSchema = mongoose.Schema({
    user: { type: ObjectId, ref: 'User', required: true },
    text: { type: String, required: true },
    link: { type: String, default: '' },
    read: { type: Boolean, default: false },
}, { timestamps: true });

notificationSchema.index({ user: 1, createdAt: -1 });

export const notificationdb = mongoose.model('Notification', notificationSchema);
