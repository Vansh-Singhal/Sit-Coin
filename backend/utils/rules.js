// Every number the payment and undo rules depend on, in one place. Money is always in paise.
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const RUPEE = 100;

export const rules = {
    maxPayment: 100000 * RUPEE,
    dailyLimit: 200000 * RUPEE,
    startingBalance: 1000 * RUPEE,
    topUp: 5000 * RUPEE,
    topUpBelow: 50000 * RUPEE,

    // A payment that looks like a slip waits this long before it leaves.
    holdFor: 60 * 1000,

    undoWindow: 7 * DAY,
    answerWithin: 24 * HOUR,
    recordWindow: 180 * DAY,

    instantAt: 70,
    receiverAt: 40,
    // A high score is not enough on its own. An instant refund also needs all of these.
    instantWithin: DAY,
    instantUpTo: 10000 * RUPEE,
    instantProof: 18,
    instantPerMonth: 3,
};

export const reasons = ['wrong_person', 'wrong_amount', 'sent_twice', 'other'];

export { MINUTE, HOUR, DAY, RUPEE };
