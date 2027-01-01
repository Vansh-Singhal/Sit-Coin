import mongoose from 'mongoose';
import request from 'supertest';

process.env.JWT_KEY = 'test-key';
process.env.NODE_ENV = 'test';
// run.js starts this database. Tests never touch any other.
if (!process.env.TEST_MONGODB_URI) throw new Error('Run the tests with npm test');
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI;
process.env.DB_NAME = `payfikar_test_${process.pid}`;

const { default: app } = await import('../app.js');
const { default: connectdb } = await import('../config/mongoose-connection.js');

export const start = connectdb;
export const stop = async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
};

let count = 0;
export const RUPEE = 100;

// Signs up a new person and returns helpers that act as them.
export const newUser = async (fullname, rupees) => {
    count += 1;
    const agent = request.agent(app);
    const body = { fullname, email: `user${count}@example.com`, contact: String(9000000000 + count), password: 'long-enough' };
    const res = await agent.post('/api/user/register').send(body).expect(201);
    const { id } = res.body.user;
    if (rupees !== undefined) await mongoose.model('User').updateOne({ _id: id }, { balance: rupees * RUPEE });
    return actor(agent, { ...body, id });
};

export const actor = (agent, details) => ({
    ...details,
    agent,
    balance: async () => (await agent.get('/api/user/me').expect(200)).body.user.balance / RUPEE,
    pay: (to, amount, more = {}) =>
        agent.post('/api/transaction/create').send({ receiver: to.id, amount: Math.round(amount * RUPEE), mode: 'contact', clientKey: `key-${Math.random()}`, ...more }),
    undo: (transaction, reason = 'wrong_person', note = '') => agent.post('/api/reversal/create').send({ transaction, reason, note }),
    reply: (id, answer) => agent.post(`/api/reversal/${id}/reply`).send({ answer }),
    payments: async () => (await agent.get('/api/transaction/get/all').expect(200)).body.transactions,
});

export const total = async () => {
    const [users] = await mongoose.model('User').aggregate([{ $group: { _id: null, sum: { $sum: '$balance' } } }]);
    const [held] = await mongoose.model('Reversals').aggregate([{ $group: { _id: null, sum: { $sum: '$held' } } }]);
    const [moving] = await mongoose.model('Transactions').aggregate([{ $match: { status: 'held' } }, { $group: { _id: null, sum: { $sum: '$amount' } } }]);
    return ((users?.sum ?? 0) + (held?.sum ?? 0) + (moving?.sum ?? 0)) / RUPEE;
};

export { app, mongoose, request };
