import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import request from 'supertest';
import app from '../app.js';
import { start, stop } from './helpers.js';
import { explainDatabaseError, settingProblems } from '../config/settings.js';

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
