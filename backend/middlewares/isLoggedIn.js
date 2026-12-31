import jwt from 'jsonwebtoken';
import { userdb } from '../models/user.js';
import { admindb } from '../models/admin.js';
import { AppError, catchAsync } from '../utils/appError.js';

const readSession = (req) => {
    if (!req.cookies.token) throw new AppError(401, 'Please sign in');
    try {
        return jwt.verify(req.cookies.token, process.env.JWT_KEY);
    } catch {
        throw new AppError(401, 'Your session has ended. Please sign in again');
    }
};

export const peekSession = (req) => {
    try {
        return readSession(req);
    } catch {
        return null;
    }
};

export const isLoggedIn = catchAsync(async (req, res, next) => {
    const session = readSession(req);
    const user = session.role === 'user' && (await userdb.findById(session.id));
    if (!user) throw new AppError(401, 'Please sign in');
    req.user = user;
    next();
});

export const isAdmin = catchAsync(async (req, res, next) => {
    const session = readSession(req);
    if (session.role !== 'admin') throw new AppError(403, 'Only the team can do this');
    if (!(await admindb.exists({ _id: session.id }))) throw new AppError(401, 'Please sign in');
    req.admin = { id: session.id };
    next();
});
