import jwt from 'jsonwebtoken';

const LIFETIME = 24 * 60 * 60;

const cookieOptions = () => ({
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
});

// role is "user" or "admin".
export const setSession = (res, { id, role }) => {
    const token = jwt.sign({ id, role }, process.env.JWT_KEY, { expiresIn: LIFETIME });
    res.cookie('token', token, { ...cookieOptions(), maxAge: LIFETIME * 1000 });
};

export const clearSession = (res) => res.clearCookie('token', cookieOptions());
