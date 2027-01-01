import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import request from 'supertest';
import app from '../app.js';
import { mongoose, start, stop } from './helpers.js';
import { explainDatabaseError, photoFolder, settingProblems } from '../config/settings.js';

describe('pages', () => {
    it('only run their own code', async () => {
        const { headers } = await request(app).get('/api/health');
        assert.match(headers['content-security-policy'], /default-src 'self'/);
        assert.doesNotMatch(headers['content-security-policy'].match(/script-src [^;]*/)[0], /unsafe-inline|'unsafe-eval'/);
        assert.equal(headers['x-powered-by'], undefined);
    });
});

describe('photos', () => {
    it('keeps pictures from development away from the live ones', () => {
        assert.equal(photoFolder({ DB_NAME: 'payfikar' }), 'payfikar');
        assert.equal(photoFolder({}), 'payfikar');
        assert.equal(photoFolder({ DB_NAME: 'payfikar_dev' }), 'payfikar-dev');
        assert.equal(photoFolder({ DB_NAME: 'payfikar_dev', CLOUDINARY_FOLDER: 'mine' }), 'mine');
    });
});

const good = { MONGODB_URI: 'mongodb+srv://me:secret@cluster.example.mongodb.net/', JWT_KEY: 'x'.repeat(32), NODE_ENV: 'production' };

describe('health', () => {
    it('is ready only while the database is connected', async () => {
        await request(app).get('/api/health').expect(503);
        await start();
        const res = await request(app).get('/api/health').expect(200);
        assert.deepEqual(res.body, { message: 'Ready', success: true });
        await stop();
        await request(app).get('/api/health').expect(503);
    });
});

describe('starting up', () => {
    it('clears short-lived records from the first release and keeps everyone else', async () => {
        await start();
        const users = mongoose.connection.collection('users');
        const person = (fullname, more) => ({ fullname, email: `${fullname}@example.com`, contact: '9000000001', account_number: '501000000001', ...more });
        await mongoose.model('User').collection.dropIndexes();
        await users.insertMany([person('old1', { expireAt: new Date() }), person('old2', { expireAt: new Date() }), person('kept')]);
        await mongoose.disconnect();
        await start();
        assert.deepEqual((await mongoose.connection.collection('users').find().toArray()).map((u) => u.fullname), ['kept']);
        await assert.rejects(mongoose.connection.collection('users').insertOne(person('copy')), { code: 11000 });
        await stop();
    });
});

describe('settings', () => {
    it('accepts good settings and names each bad one', () => {
        assert.deepEqual(settingProblems(good), []);
        assert.equal(settingProblems({}).length, 2);
        assert.match(settingProblems({ ...good, MONGODB_URI: '"mongodb+srv://x"' })[0], /quotes/);
        assert.match(settingProblems({ ...good, MONGODB_URI: 'mongodb+srv://me:<db_password>@x.net' })[0], /placeholder/);
        assert.match(settingProblems({ ...good, JWT_KEY: 'short' })[0], /too short/);
    });

    it('explains the usual database errors without repeating the address', () => {
        const explain = (message, name = 'Error') => explainDatabaseError(Object.assign(new Error(message), { name }));
        assert.match(explain('bad auth : authentication failed'), /Database Access/);
        assert.match(explain('querySrv ENOTFOUND _mongodb._tcp.x.net'), /does not exist/);
        assert.match(explain('Could not connect to any servers in your MongoDB Atlas cluster', 'MongooseServerSelectionError'), /0\.0\.0\.0\/0/);
    });
});
