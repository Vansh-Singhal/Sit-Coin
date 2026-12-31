import path from 'path';
import { fileURLToPath } from 'url';
import cookieParser from 'cookie-parser';
import express from 'express';
import mongoose from 'mongoose';
import { errorHandler, notFound } from './middlewares/errorHandler.js';
import adminRouter from './routes/adminRouter.js';
import requestRouter from './routes/requestRouter.js';
import reversalRouter from './routes/reversalRouter.js';
import transactionRouter from './routes/transactionRouter.js';
import userRouter from './routes/userRouter.js';

const app = express();
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../frontend/dist');

app.disable('x-powered-by');
// The host puts a proxy in front of the app. Rate limits need the visitor's address, not the proxy's.
app.set('trust proxy', 1);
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
    app.use(express.static(dist));
    app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use(errorHandler);

export default app;
