// The real app on a private MongoDB in memory, filled by the seed script.
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';

const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
Object.assign(process.env, {
    NODE_ENV: 'production',
    MONGODB_URI: mongo.getUri(),
    DB_NAME: 'payfikar_test',
    JWT_KEY: 'only-for-browser-tests-only-for-browser-tests',
    // Sign-in limits then count each test as its own visitor: see helpers.js.
    RAILWAY_ENVIRONMENT_ID: 'e2e',
    CLOUD_NAME: '',
    CLOUDINARY_API_KEY: '',
    CLOUDINARY_API_SECRET: '',
});

const { default: connectdb } = await import('../backend/config/mongoose-connection.js');
const { seed } = await import('../backend/scripts/seed.js');
await connectdb();
await seed('a-password-for-tests');
await import('../backend/server.js');

process.on('SIGTERM', async () => {
    await mongo.stop();
    process.exit(0);
});
