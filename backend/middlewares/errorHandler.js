import debug from 'debug';
import multer from 'multer';

const dbgr = debug('development:error');

export const notFound = (req, res) => res.status(404).json({ message: 'Not found', success: false });

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        return res.status(400).json({ message: 'Choose one picture under 2 MB', success: false });
    }
    if (err.status && err.status < 500 || err.extra) {
        return res.status(err.status).json({ message: err.message, success: false, ...err.extra });
    }
    dbgr(err);
    if (process.env.NODE_ENV === 'production') console.error(err);
    return res.status(500).json({ message: 'Something went wrong. Please try again', success: false });
};
