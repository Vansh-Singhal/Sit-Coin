import path from 'path';
import { fileURLToPath } from 'url';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { errorHandler, notFound } from './middlewares/errorHandler.js';
import adminRouter from './routes/adminRouter.js';
import requestRouter from './routes/requestRouter.js';
import reversalRouter from './routes/reversalRouter.js';
import transactionRouter from './routes/transactionRouter.js';
import userRouter from './routes/userRouter.js';

const app = express();
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../frontend/dist');

// The host puts a proxy in front of the app. Rate limits need the visitor's address, not the proxy's.
app.set('trust proxy', 1);
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            // The QR reader is WebAssembly.
            scriptSrc: ["'self'", "'wasm-unsafe-eval'"],
            // React and the animations set style attributes.
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com'],
            // Small fonts and the scanner's sound are built into the code as data.
            fontSrc: ["'self'", 'data:'],
            mediaSrc: ["'self'", 'data:', 'blob:'],
            // Lets a production build run on your own computer, without https.
            upgradeInsecureRequests: null,
        },
    },
}));
app.use(express.json({ limit: '20kb' }));
app.use(cookieParser());

// The host calls this to see whether the app is ready. Without the database it isn't.
app.get('/api/health', (req, res) => {
    const ready = mongoose.connection.readyState === 1;
    res.set('Cache-Control', 'no-store').status(ready ? 200 : 503).json({ message: ready ? 'Ready' : 'The database is not connected', success: ready });
});

app.use('/api/user', userRouter);
app.use('/api/transaction', transactionRouter);
app.use('/api/reversal', reversalRouter);
app.use('/api/request', requestRouter);
app.use('/api/admin', adminRouter);
app.use('/api', notFound);

if (process.env.NODE_ENV === 'production') {
    // Vite puts a code from the contents in these names, so they never change. The page itself must stay fresh.
    app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y' }), notFound);
    app.use(express.static(dist, { index: false, maxAge: '1h' }));
    app.get('*', (req, res) => res.set('Cache-Control', 'no-cache').sendFile(path.join(dist, 'index.html')));
}

app.use(errorHandler);

export default app;
