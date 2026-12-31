import debug from 'debug';
import { reversaldb } from '../models/reversals.js';
import { transactiondb } from '../models/transactions.js';
import { releaseHeld } from './payments.js';
import { settleUnanswered } from './undo.js';

const dbgr = debug('development:settle');
let running = null;

const run = async () => {
    const due = { $lte: new Date() };
    const [held, unanswered] = await Promise.all([
        transactiondb.find({ status: 'held', releaseAt: due }).select('_id').limit(100).lean(),
        reversaldb.find({ status: 'asked', respondBy: due }).select('_id').limit(100).lean(),
    ]);
    for (const [settleOne, items] of [[releaseHeld, held], [settleUnanswered, unanswered]]) {
        for (const { _id } of items) {
            // One stuck item must not stop the others. It is tried again on the next run.
            await settleOne(_id).catch((error) => dbgr(error));
        }
    }
};

// Finishes everything whose time is up. Runs on a timer and before reads, so a sleeping server catches up when it wakes.
export const settleDue = () => (running ??= run().finally(() => { running = null; }));

export const startSettling = () => {
    const timer = setInterval(() => settleDue().catch((error) => dbgr(error)), 5000);
    timer.unref();
    return timer;
};
