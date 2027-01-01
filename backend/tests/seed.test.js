import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { app, mongoose, request, start, stop, total } from './helpers.js';
import { seed } from '../scripts/seed.js';

const PASSWORD = 'a-private-password';
before(start);
after(stop);

describe('seed', () => {
    it('needs a private password', async () => {
        await assert.rejects(seed(''), /SEED_PASSWORD/);
    });

    it('fills an empty database that the app can use at once', async () => {
        const added = await seed(PASSWORD);
        assert.deepEqual([added.User, added.Transactions, added.Reversals], [12, 55, 7]);
        const agent = request.agent(app);
        await agent.post('/api/user/login').send({ email: 'aarav.nair@payfikar.in', password: PASSWORD }).expect(200);
        const { transactions } = (await agent.get('/api/transaction/get/all').expect(200)).body;
        assert.equal(transactions.length, 42);
        const newest = Date.now() - new Date(transactions[0].createdAt);
        assert.ok(newest > 0 && newest < 2 * 864e5, 'the newest payment is from the last day or so');
        const team = request.agent(app);
        await team.post('/api/admin/login').send({ email: 'team@payfikar.in', password: PASSWORD }).expect(200);
        assert.equal((await team.get('/api/admin/reversals').expect(200)).body.reversals.filter((r) => r.status === 'review').length, 2);
    });

    it('never touches a database that has data', async () => {
        const before = await total();
        await assert.rejects(seed(PASSWORD), /already has data/);
        assert.equal(await total(), before);
        assert.equal(await mongoose.model('User').countDocuments(), 12);
    });
});
