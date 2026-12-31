// Tries every setting against the real services: npm run check-setup
import 'dotenv/config';
import { v2 as cloudinary } from 'cloudinary';
import mongoose from 'mongoose';
import connectdb from '../config/mongoose-connection.js';
import { explainDatabaseError, settingProblems } from '../config/settings.js';
import { admindb } from '../models/admin.js';

let failed = false;
const good = (text) => console.log(`OK    ${text}`);
const bad = (text) => { failed = true; console.log(`FIX   ${text}`); };

const problems = settingProblems({ ...process.env, NODE_ENV: 'production' });
problems.forEach(bad);
if (!problems.some((p) => p.startsWith('JWT_KEY'))) good('JWT_KEY is long enough');

if (!problems.some((p) => p.startsWith('MONGODB_URI'))) {
    try {
        await connectdb();
        good(`Connected to the database "${mongoose.connection.name}"`);
        // Payments need transactions, which a database without a replica set can't do. This one changes nothing.
        await mongoose.connection.transaction((session) => admindb.findOne().session(session));
        good('The database supports safe payments');
        const team = await admindb.countDocuments();
        console.log(team ? `OK    Team accounts: ${team}` : 'NOTE  No team account yet. Create one with npm run create-admin');
    } catch (error) {
        bad(/replica set|Transaction numbers/i.test(error.message) ? 'This database does not support transactions. Use Atlas or a replica set.' : explainDatabaseError(error));
    }
    await mongoose.disconnect();
}

const { CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
if (!CLOUD_NAME && !CLOUDINARY_API_KEY && !CLOUDINARY_API_SECRET) {
    console.log('NOTE  Cloudinary is not set, so profile photos are off. Everything else works');
} else if (!CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    bad('Cloudinary needs all three: CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET');
} else {
    try {
        cloudinary.config({ cloud_name: CLOUD_NAME, api_key: CLOUDINARY_API_KEY, api_secret: CLOUDINARY_API_SECRET });
        await cloudinary.api.ping();
        good('Cloudinary accepted the keys');
    } catch (error) {
        bad(`Cloudinary refused the keys: ${error.error?.message ?? error.message}`);
    }
}

console.log(failed ? '\nFix the lines marked FIX, then run this again.' : '\nReady to deploy.');
process.exit(failed ? 1 : 0);
