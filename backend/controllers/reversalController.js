import { previewUndo, replyToUndo, requestUndo, withdrawUndo } from '../services/undo.js';
import { catchAsync } from '../utils/appError.js';
import { showReversal } from '../utils/present.js';

const send = (res, reversal, req, message, status = 200) =>
    res.status(status).json({ message, reversal: showReversal(reversal, req.user._id), success: true });

export const previewReversal = catchAsync(async (req, res) => {
    res.json({ outcomes: await previewUndo(req.user, req.params.id), success: true });
});

export const requestReversal = catchAsync(async (req, res) => {
    const reversal = await requestUndo(req.user, req.valid);
    send(res, reversal, req, reversal.status === 'refunded' ? 'Your money is back' : 'Request sent', 201);
});

export const replyToReversal = catchAsync(async (req, res) => {
    const reversal = await replyToUndo(req.user, req.params.id, req.valid);
    send(res, reversal, req, reversal.status === 'refunded' ? 'Money returned' : 'Sent to our team');
});

export const withdrawReversal = catchAsync(async (req, res) => {
    send(res, await withdrawUndo(req.user, req.params.id), req, 'Request withdrawn');
});
