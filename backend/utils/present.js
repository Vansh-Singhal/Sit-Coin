// Shapes database records for the app. Only what is listed here ever leaves the server.
import { rules } from './rules.js';

export const showPerson = (user) => ({
    id: user._id,
    fullname: user.fullname,
    contact: user.contact,
    photo: user.photo,
});

export const showMe = (user) => ({
    ...showPerson(user),
    email: user.email,
    account_number: user.account_number,
    balance: user.balance,
    blocked: user.blocked,
    changedAt: user.changedAt,
    demo: Boolean(user.sandbox),
});

export const showReversal = (reversal, viewerId = null) => ({
    id: reversal._id,
    transaction: reversal.transaction?._id ?? reversal.transaction,
    mine: viewerId ? String(reversal.sender?._id ?? reversal.sender) === String(viewerId) : undefined,
    amount: reversal.amount,
    reason: reversal.reason,
    note: reversal.note,
    score: reversal.score,
    parts: reversal.parts,
    status: reversal.status,
    held: reversal.held,
    refunded: reversal.refunded,
    respondBy: reversal.respondBy,
    reply: reversal.reply?.answer ? reversal.reply : null,
    decidedBy: reversal.decidedBy,
    teamNote: reversal.teamNote,
    createdAt: reversal.createdAt,
    decidedAt: reversal.decidedAt,
});

export const showPayment = (payment, viewerId, reversal = null) => {
    const out = String(payment.sender._id) === String(viewerId);
    return {
        id: payment._id,
        out,
        other: showPerson(out ? payment.receiver : payment.sender),
        amount: payment.amount,
        refunded: payment.refunded,
        mode: payment.mode,
        note: payment.note,
        status: payment.status,
        createdAt: payment.createdAt,
        releaseAt: payment.releaseAt,
        undoUntil: out && payment.status === 'completed' && !reversal ? new Date(+payment.completedAt + rules.undoWindow) : null,
        reversal: reversal && showReversal(reversal, viewerId),
    };
};

export const showRequest = (request, viewerId) => {
    const mine = String(request.from._id) === String(viewerId);
    return {
        id: request._id,
        mine,
        other: showPerson(mine ? request.to : request.from),
        amount: request.amount,
        note: request.note,
        status: request.status,
        group: request.group,
        createdAt: request.createdAt,
    };
};
