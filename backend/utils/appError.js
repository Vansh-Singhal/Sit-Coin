// An error whose message is safe to show to the person using the app.
export class AppError extends Error {
    constructor(status, message, extra = {}) {
        super(message);
        this.status = status;
        this.extra = extra;
    }
}

// Sends anything thrown in an async controller to the error handler, so no request is left hanging.
export const catchAsync = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
