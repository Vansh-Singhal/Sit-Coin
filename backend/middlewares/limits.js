import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

// Counts per person once signed in, otherwise per address. Railway sets X-Real-IP itself and overwrites whatever
// a visitor sends. Other hosts may pass a fake one through, so it is only trusted there.
const visitor = (req) => {
    if (req.user) return String(req.user._id);
    const address = process.env.RAILWAY_ENVIRONMENT_ID && req.get('x-real-ip');
    return ipKeyGenerator(address || req.ip);
};

const limit = (minutes, count, message) =>
    rateLimit({
        windowMs: minutes * 60 * 1000,
        limit: count,
        keyGenerator: visitor,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
        skip: () => process.env.NODE_ENV === 'test',
        message: { message, success: false },
    });

export const signInLimit = limit(15, 20, 'Too many tries. Wait a few minutes and try again');
export const demoLimit = limit(60, 20, 'Too many demos started. Try again later');
export const payLimit = limit(1, 20, 'That was a lot of payments. Wait a minute and try again');
export const lookupLimit = limit(1, 40, 'Too many searches. Wait a minute and try again');
