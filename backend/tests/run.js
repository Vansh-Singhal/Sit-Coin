// Starts a private MongoDB in memory, runs every test file against it, then throws it away.
import { spawn } from 'node:child_process';
import { globSync } from 'node:fs';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';

// Payments need transactions, and those need a replica set.
const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
const tests = spawn(process.execPath, ['--test', ...process.argv.slice(2), ...globSync('backend/tests/*.test.js')], {
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: 'test', TEST_MONGODB_URI: mongo.getUri() },
});
tests.on('close', async (code) => {
    await mongo.stop();
    process.exit(code ?? 1);
});
