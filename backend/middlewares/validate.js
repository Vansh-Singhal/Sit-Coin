import { z } from 'zod';
import { AppError, catchAsync } from '../utils/appError.js';
import { reasons, rules } from '../utils/rules.js';

export const validate = (schema, source = 'body') =>
    catchAsync(async (req, res, next) => {
        const result = schema.safeParse(req[source] ?? {});
        if (!result.success) {
            const { message, path } = result.error.issues[0];
            throw new AppError(400, message, { field: path.join('.') });
        }
        req.valid = result.data;
        next();
    });

export const validId = (req, res, next, id) =>
    /^[a-f\d]{24}$/i.test(id) ? next() : next(new AppError(404, 'Not found'));

const text = (max, message) => z.string({ message }).trim().min(1, message).max(max, `Keep it under ${max} characters`);
const id = z.string().regex(/^[a-f\d]{24}$/i, 'Not found');
const digits = (length, message) =>
    z.string({ message }).transform((v) => v.replace(/\D/g, '')).refine((v) => v.length === length, message);
const note = z.string().trim().max(80, 'Keep the note under 80 characters').default('');
const amount = z
    .number({ message: 'Enter an amount' })
    .int('Use at most two decimals')
    .positive('Enter an amount')
    .max(rules.maxPayment, 'You can send up to ₹1,00,000 at a time');

const fullname = text(60, 'Enter your full name');
const email = z.string({ message: 'Enter your email' }).trim().toLowerCase().pipe(z.email('Enter a valid email'));

export const schemas = {
    register: z.object({
        fullname,
        email,
        contact: digits(10, 'Enter a 10-digit mobile number'),
        password: z.string({ message: 'Choose a password' }).min(8, 'Use at least 8 characters').max(72, 'Use at most 72 characters'),
    }),
    login: z.object({ email, password: z.string({ message: 'Enter your password' }).min(1, 'Enter your password') }),
    profile: z.object({ fullname }),
    find: z.object({ q: z.string().transform((v) => v.replace(/\D/g, '')) }),
    qr: z.object({ amount: z.coerce.number().int().positive().max(rules.maxPayment).optional().catch(undefined) }),
    switchUser: z.object({ id: id.nullable() }),
    check: z.object({ receiver: id, amount }),
    pay: z.object({
        receiver: id,
        amount,
        note,
        mode: z.enum(['contact', 'qr', 'bank']),
        clientKey: z.string().min(8).max(64),
        confirmed: z.boolean().default(false),
        request: id.optional(),
    }),
    undo: z.object({ transaction: id, reason: z.enum(reasons, { message: 'Pick a reason' }), note: z.string().trim().max(200, 'Keep it under 200 characters').default('') }),
    reply: z.object({ answer: z.enum(['return', 'keep']), note: z.string().trim().max(200, 'Keep it under 200 characters').default('') }),
    decide: z.object({ decision: z.enum(['refund', 'refuse']), note: z.string().trim().max(200, 'Keep it under 200 characters').default('') }),
    block: z.object({ blocked: z.boolean() }),
    ask: z.object({ people: z.array(id).min(1, 'Choose who to ask').max(10, 'Ask up to 10 people at once'), amount, note, split: z.boolean().default(false) }),
};
