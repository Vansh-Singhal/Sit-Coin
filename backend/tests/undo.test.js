import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { actor, app, mongoose, newUser, request, start, stop, total } from './helpers.js';
import { settleDue } from '../services/settle.js';
import { decideUndo } from '../services/undo.js';

before(start);
after(stop);

const HOUR = 36e5;
const Reversals = () => mongoose.model('Reversals');
const age = (id, ms) => mongoose.model('Transactions').updateOne({ _id: id }, { completedAt: new Date(Date.now() - ms) });
const team = { id: new mongoose.Types.ObjectId(), sandbox: null };

// Two people and one delivered payment between them.
const paid = async (rupees, { pays = 50000, has = 0 } = {}) => {
    const [a, b] = [await newUser('Asha Pillai', pays), await newUser('Bilal Shaikh', has)];
    const { body } = await a.pay(b, rupees, { confirmed: true }).expect(201);
    if (body.transaction.status === 'held') {
        await mongoose.model('Transactions').updateOne({ _id: body.transaction.id }, { releaseAt: new Date(0) });
        await settleDue();
    }
    return { a, b, id: body.transaction.id };
};

describe('undo', () => {
    it('refunds a clear mistake at once, and only once', async () => {
        const { a, b, id } = await paid(400);
        const before = await total();
        const preview = (await a.agent.get(`/api/reversal/preview/${id}`).expect(200)).body.outcomes;
        assert.equal(preview.wrong_person.route, 'refunded');
        const results = await Promise.all([a.undo(id), a.undo(id), a.undo(id)]);
        assert.equal(results.filter((r) => r.status === 201).length, 1, results.map((r) => r.status + r.body.message).join());
        assert.deepEqual([await a.balance(), await b.balance(), await total()], [50000, 0, before]);
        assert.equal((await a.payments())[0].status, 'reversed');
    });

    it('asks the receiver, holds the money, and returns it when they agree', async () => {
        const { a, b, id } = await paid(12000);
        const { reversal } = (await a.undo(id).expect(201)).body;
        assert.equal(reversal.status, 'asked');
        assert.equal(await b.balance(), 0);
        await b.pay(a, 1).expect(400);
        await a.reply(reversal.id, 'return').expect(404);
        await b.reply(reversal.id, 'return').expect(200);
        await b.reply(reversal.id, 'return').expect(409);
        assert.deepEqual([await a.balance(), await b.balance()], [50000, 0]);
    });

    it('goes to the team when the receiver disagrees, and gives the money back if refused', async () => {
        const { a, b, id } = await paid(12000);
        const { reversal } = (await a.undo(id)).body;
        await assert.rejects(decideUndo(team, reversal.id, { decision: 'refund', note: '' }), /Still waiting/);
        await b.reply(reversal.id, 'keep').expect(200);
        await b.reply(reversal.id, 'return').expect(409);
        await decideUndo(team, reversal.id, { decision: 'refuse', note: 'Paid for a service' });
        await assert.rejects(decideUndo(team, reversal.id, { decision: 'refund', note: '' }), /already settled/);
        assert.deepEqual([await a.balance(), await b.balance()], [38000, 12000]);
        await a.undo(id).expect(409);
        const [payment] = await a.payments();
        assert.deepEqual([payment.reversal.status, payment.reversal.teamNote], ['refused', 'Paid for a service']);
    });

    it('does not freeze money on a weak claim', async () => {
        const { a, b, id } = await paid(20000);
        await age(id, 6 * 24 * HOUR);
        const { reversal } = (await a.undo(id, 'other').expect(201)).body;
        assert.deepEqual([reversal.status, reversal.held, await b.balance()], ['review', 0, 20000]);
        await b.pay(await newUser('Chitra Rao'), 15000, { confirmed: true }).expect(201);
        await mongoose.model('Transactions').updateMany({ status: 'held' }, { releaseAt: new Date(0) });
        await decideUndo(team, reversal.id, { decision: 'refund', note: '' });
        assert.deepEqual([await a.balance(), await b.balance()], [35000, 0]);
        assert.equal((await a.payments())[0].refunded, 500000);
    });

    it('settles silence: small claims are refunded, large ones go to the team', async () => {
        const late = async (rupees, reason) => {
            const { a, id } = await paid(rupees);
            await age(id, 60 * HOUR);
            const { reversal } = (await a.undo(id, reason).expect(201)).body;
            assert.equal(reversal.status, 'asked');
            await Reversals().updateOne({ _id: reversal.id }, { respondBy: new Date(0) });
            await Promise.all([settleDue(), settleDue()]);
            return Reversals().findById(reversal.id);
        };
        const small = await late(500, 'wrong_person');
        assert.deepEqual([small.status, small.decidedBy, small.refunded], ['refunded', 'no_reply', 50000]);
        const large = await late(15000, 'wrong_person');
        assert.deepEqual([large.status, large.held], ['review', 1500000]);
    });

    it('can be withdrawn, which frees the held money', async () => {
        const { a, b, id } = await paid(12000);
        const { reversal } = (await a.undo(id)).body;
        await b.agent.post(`/api/reversal/${reversal.id}/withdraw`).expect(404);
        await a.agent.post(`/api/reversal/${reversal.id}/withdraw`).expect(200);
        assert.equal(await b.balance(), 12000);
        await b.reply(reversal.id, 'return').expect(409);
    });

    it('only works for the sender, within 7 days', async () => {
        const { a, b, id } = await paid(400);
        await b.undo(id).expect(404);
        await age(id, 7 * 24 * HOUR + 1000);
        await a.undo(id).expect(409);
    });
});

describe('team area', () => {
    it('is closed to users and strangers', async () => {
        const { a, id } = await paid(20000);
        const { reversal } = (await a.undo(id)).body;
        for (const [method, path] of [['get', 'users'], ['get', 'reversals'], ['get', 'summary'], ['post', `reversals/${reversal.id}/decide`], ['post', `users/${a.id}/block`]]) {
            await a.agent[method](`/api/admin/${path}`).send({ decision: 'refund', blocked: false }).expect(403);
            await request(app)[method](`/api/admin/${path}`).expect(401);
        }
        await request(app).post('/api/admin/register').send({ fullname: 'X', email: 'x@example.com', password: 'long-enough' }).expect(401);
    });
});

describe('demo', () => {
    const open = async () => {
        const agent = request.agent(app);
        await agent.post('/api/user/demo').expect(201);
        const { people } = (await agent.get('/api/user/demo/people')).body;
        return { me: actor(agent, people[0]), people, as: (id) => agent.post('/api/user/demo/switch').send({ id }) };
    };

    it('shows the same request from both sides and to the team', async () => {
        const { me, people, as } = await open();
        const payment = (await me.payments()).find((p) => p.other.fullname === 'Rohan Das');
        const { reversal } = (await me.undo(payment.id).expect(201)).body;
        assert.equal(reversal.status, 'asked');
        await as(people.find((p) => p.fullname === 'Rohan Das').id).expect(200);
        await me.reply(reversal.id, 'keep').expect(200);
        await as(null).expect(200);
        const { reversals } = (await me.agent.get('/api/admin/reversals').expect(200)).body;
        assert.equal(reversals.length, 4);
        const { summary } = (await me.agent.get('/api/admin/summary').expect(200)).body;
        assert.equal(Object.values(summary.outcomes).reduce((a, b) => a + b, 0), 4);
        assert.ok(summary.payments > 0);
        await me.agent.post(`/api/admin/reversals/${reversal.id}/decide`).send({ decision: 'refund', note: 'ok' }).expect(200);
        await as(people[0].id).expect(200);
        assert.equal((await me.payments()).find((p) => p.id === payment.id).status, 'reversed');
    });

    it('scores the mix-up between the two Priyas high enough to refund', async () => {
        const { me } = await open();
        const [slip] = await me.payments();
        const { outcomes } = (await me.agent.get(`/api/reversal/preview/${slip.id}`)).body;
        assert.deepEqual([slip.other.fullname, outcomes.wrong_person.route], ['Priya Shah', 'refunded']);
    });

    it('cannot see or touch anyone outside its sandbox', async () => {
        const real = await newUser('Real Person', 1000);
        const [one, two] = [await open(), await open()];
        await one.me.pay(real, 10).expect(404);
        await one.me.pay(two.me, 10).expect(404);
        await real.pay(one.me, 10).expect(404);
        assert.equal((await one.me.agent.get(`/api/user/find?q=${real.contact}`)).body.person, null);
        await one.as(real.id).expect(404);
        await real.agent.post('/api/user/demo/switch').send({ id: null }).expect(403);
        await one.as(null).expect(200);
        const { users } = (await one.me.agent.get('/api/admin/users')).body;
        assert.equal(users.length, 7);
        await one.me.agent.post(`/api/admin/users/${real.id}/block`).send({ blocked: true }).expect(404);
        await two.as(null);
        const [other] = (await two.me.agent.get('/api/admin/reversals')).body.reversals;
        await one.me.agent.post(`/api/admin/reversals/${other.id}/decide`).send({ decision: 'refund' }).expect(404);
    });

    it('blocked people cannot send', async () => {
        const { me, people, as } = await open();
        await as(null);
        await me.agent.post(`/api/admin/users/${people[0].id}/block`).send({ blocked: true }).expect(200);
        await as(people[0].id);
        await me.pay(people[1], 10).expect(403);
    });
});
