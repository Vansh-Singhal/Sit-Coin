import { rateLimit } from 'express-rate-limit';

const limit = (minutes, count, message) =>
    rateLimit({
        windowMs: minutes * 60 * 1000,
        limit: count,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
        skip: () => process.env.NODE_ENV === 'test',
        message: { message, success: false },
    });

export const signInLimit = limit(15, 20, 'Too many tries. Wait a few minutes and try again');
export const demoLimit = limit(60, 20, 'Too many demos started. Try again later');
export const payLimit = limit(1, 20, 'That was a lot of payments. Wait a minute and try again');
export const lookupLimit = limit(1, 40, 'Too many searches. Wait a minute and try again');
