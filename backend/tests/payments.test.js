import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { mongoose, newUser, request, app, start, stop, total } from './helpers.js';
import { v2 as cloudinary } from 'cloudinary';
import { settleDue } from '../services/settle.js';

before(start);
after(stop);

describe('payments', () => {
    it('moves the money once and tells the receiver', async () => {
        const [a, b] = [await newUser('Asha Pillai', 1000), await newUser('Bilal Shaikh', 0)];
        const res = await a.pay(b, 250.5, { note: 'Lunch' }).expect(201);
        assert.equal(res.body.transaction.status, 'completed');
        assert.deepEqual([await a.balance(), await b.balance()], [749.5, 250.5]);
        const { body } = await b.agent.get('/api/user/notifications');
        assert.equal(body.notifications[0].text, 'Asha sent you ₹250.50');
        assert.equal((await b.payments())[0].out, false);
    });

    it('ignores a repeated tap', async () => {
        const [a, b] = [await newUser('Chitra Rao', 1000), await newUser('Dev Sen', 0)];
        const results = await Promise.all([1, 2, 3].map(() => a.pay(b, 100, { clientKey: 'same-key-1' })));
        assert.deepEqual(results.map((r) => r.status), [201, 201, 201]);
        assert.equal(new Set(results.map((r) => r.body.transaction.id)).size, 1);
        assert.equal(await a.balance(), 900);
    });

    it('never spends the same money twice when payments race', async () => {
        const [a, b] = [await newUser('Esha Nanda', 500), await newUser('Farid Khan', 0)];
        const results = await Promise.all(Array.from({ length: 6 }, (_, i) => a.pay(b, 200 + i, { confirmed: true })));
        assert.ok(results.every((r) => [201, 400].includes(r.status)), results.map((r) => r.status).join());
        assert.equal(results.filter((r) => r.status === 201).length, 2);
        assert.ok((await a.balance()) >= 0);
        assert.equal((await a.balance()) + (await b.balance()), 500);
    });

    it('refuses bad amounts, yourself, strangers and too much', async () => {
        const [a, b] = [await newUser('Gita Bose', 1000), await newUser('Hari Menon', 0)];
        await a.pay(b, -5).expect(400);
        await a.pay(b, 0).expect(400);
        await a.pay(b, 1.234, { amount: 123.4 }).expect(400);
        await a.pay(b, 1, { amount: '100' }).expect(400);
        await a.pay(a, 10).expect(400);
        await a.pay({ id: 'nope' }, 10).expect(400);
        await a.pay({ id: 'a'.repeat(24) }, 10).expect(404);
        await a.pay(b, 1001).expect(400);
        assert.equal(await a.balance(), 1000);
        assert.deepEqual((await a.payments()).map((p) => p.status), ['failed']);
        assert.equal((await b.payments()).length, 0);
    });

    it('tells the app how fresh its payment list is', async () => {
        const [a, b] = [await newUser('Tara Bhatt', 1000), await newUser('Uday Kale', 0)];
        const list = async (who) => (await who.agent.get('/api/transaction/get/all').expect(200)).body;
        const before = await list(b);
        assert.equal(before.changedAt, (await b.agent.get('/api/user/me')).body.user.changedAt);
        await a.pay(b, 100).expect(201);
        const later = await list(b);
        assert.equal(later.transactions.length, 1);
        assert.ok(new Date(later.changedAt) > new Date(before.changedAt));
    });

    it('stops at the daily limit', async () => {
        const [a, b] = [await newUser('Indu Nair', 500000), await newUser('Jai Rathod', 0)];
        const old = { sender: a.id, receiver: b.id, mode: 'contact', status: 'completed', completedAt: new Date() };
        await mongoose.model('Transactions').create([1, 2].map((i) => ({ ...old, amount: 95000 * 100, clientKey: `old-key-${i}` })));
        await a.pay(b, 9000).expect(201);
        const res = await a.pay(b, 2000).expect(400);
        assert.match(res.body.message, /a day/);
    });

    it('warns first, then holds a risky payment so it can be cancelled', async () => {
        const [a, b] = [await newUser('Kiran Joshi', 50000), await newUser('Leela Das', 0)];
        await a.pay(b, 500).expect(201);
        const warned = await a.pay(b, 5000).expect(409);
        assert.equal(warned.body.warnings[0].code, 'amount');
        const { body } = await a.pay(b, 5000, { confirmed: true }).expect(201);
        assert.equal(body.transaction.status, 'held');
        assert.deepEqual([await a.balance(), await b.balance(), (await b.payments()).length], [44500, 500, 1]);

        await b.agent.post(`/api/transaction/${body.transaction.id}/cancel`).expect(409);
        await a.agent.post(`/api/transaction/${body.transaction.id}/cancel`).expect(200);
        await a.agent.post(`/api/transaction/${body.transaction.id}/cancel`).expect(409);
        assert.equal(await a.balance(), 49500);
    });

    it('delivers a held payment once its time is up', async () => {
        const [a, b] = [await newUser('Manu Pillai', 50000), await newUser('Nila Roy', 0)];
        const { body } = await a.pay(b, 20000, { confirmed: true }).expect(201);
        await mongoose.model('Transactions').updateOne({ _id: body.transaction.id }, { releaseAt: new Date(Date.now() - 1) });
        await Promise.all([settleDue(), settleDue(), b.balance()]);
        assert.equal(await b.balance(), 20000);
        await a.agent.post(`/api/transaction/${body.transaction.id}/cancel`).expect(409);
        assert.equal(await a.balance(), 30000);
    });
});

describe('money requests', () => {
    it('splits a bill and is paid once', async () => {
        const [a, b, c] = [await newUser('Omar Ali', 0), await newUser('Pooja Shah', 1000), await newUser('Qadir Beg', 1000)];
        await a.agent.post('/api/request/create').send({ people: [b.id, c.id], amount: 90000, note: 'Dinner', split: true }).expect(201);
        const [ask] = (await b.agent.get('/api/request/get/all')).body.requests;
        assert.equal(ask.amount, 30000);
        await b.pay(a, 200, { request: ask.id }).expect(400);
        const both = await Promise.all([b.pay(a, 300, { request: ask.id }), b.pay(a, 300, { request: ask.id })]);
        assert.deepEqual(both.map((r) => r.status).sort(), [201, 409]);
        assert.deepEqual([await a.balance(), await b.balance()], [300, 700]);

        const [other] = (await c.agent.get('/api/request/get/all')).body.requests;
        await b.agent.post(`/api/request/${other.id}/decline`).expect(409);
        await c.agent.post(`/api/request/${other.id}/decline`).expect(200);
        await c.pay(a, 300, { request: other.id }).expect(409);
    });
});

describe('accounts', () => {
    it('checks details, keeps the password private and signs in', async () => {
        const a = await newUser('Rhea Kapoor');
        const again = await request(app).post('/api/user/register').send({ fullname: 'X', email: a.email.toUpperCase(), contact: '9999999999', password: 'long-enough' }).expect(409);
        assert.equal(again.body.field, 'email');
        await request(app).post('/api/user/register').send({ fullname: 'X', email: 'x@example.com', contact: '123', password: 'long-enough' }).expect(400);
        await request(app).post('/api/user/login').send({ email: a.email, password: 'wrong-password' }).expect(400);
        await request(app).post('/api/user/login').send({ email: { $ne: '' }, password: { $ne: '' } }).expect(400);
        const res = await request(app).post('/api/user/login').send({ email: a.email, password: a.password }).expect(200);
        assert.match(res.headers['set-cookie'][0], /HttpOnly.*SameSite=Strict/i);
        assert.ok(!JSON.stringify(res.body).includes('password'));
    });

    it('saves a profile photo and refuses other files', async (t) => {
        Object.assign(process.env, { CLOUD_NAME: 'test', CLOUDINARY_API_KEY: 'test', CLOUDINARY_API_SECRET: 'test' });
        const upload = t.mock.method(cloudinary.uploader, 'upload', async () => ({ secure_url: 'https://example.com/me.png' }));
        const a = await newUser('Vani Rao');
        const picture = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
        const { user } = (await a.agent.post('/api/user/photo').attach('photo', picture, { filename: 'me.png', contentType: 'image/png' }).expect(200)).body;
        assert.equal(user.photo, 'https://example.com/me.png');
        assert.equal(upload.mock.calls[0].arguments[0], 'data:image/png;base64,iVBORw==');
        assert.deepEqual([upload.mock.calls[0].arguments[1].asset_folder, upload.mock.calls[0].arguments[1].public_id], ['payfikar', `payfikar/${a.id}`]);
        await a.agent.post('/api/user/photo').attach('photo', picture, { filename: 'me.html', contentType: 'text/html' }).expect(400);
        assert.equal(upload.mock.callCount(), 1);
    });

    it('answers when the session is missing or broken', async () => {
        await request(app).get('/api/user/me').expect(401);
        await request(app).get('/api/user/me').set('Cookie', 'token=broken').expect(401);
    });

    it('finds people by full number only and ranks the people you pay', async () => {
        const [a, b, c] = [await newUser('Sana Mir', 1000), await newUser('Tara Paul'), await newUser('Uma Devi')];
        assert.equal((await a.agent.get(`/api/user/find?q=${b.contact}`)).body.person.id, b.id);
        assert.equal((await a.agent.get(`/api/user/find?q=${b.contact.slice(0, 6)}`)).body.person, null);
        await a.pay(b, 50); await a.pay(c, 20); await a.pay(c, 30);
        const { people } = (await a.agent.get('/api/user/people')).body;
        assert.deepEqual(people.map((p) => [p.id, p.usual]), [[c.id, 2500], [b.id, 5000]]);
    });

    it('serves a QR code', async () => {
        const a = await newUser('Vani Rao');
        const res = await a.agent.get('/api/user/qr?amount=25000').expect(200);
        assert.match(res.headers['content-type'], /svg/);
    });
});

it('no money appears or disappears', async () => {
    const before = await total();
    const [a, b] = [await newUser('Wasim Raja', 700), await newUser('Xena Paul', 300)];
    await Promise.all([a.pay(b, 10), b.pay(a, 20), a.pay(b, 30), b.pay(a, 40)]);
    assert.equal(await total(), before + 1000);
});
