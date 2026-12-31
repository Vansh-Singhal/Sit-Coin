// Creates a team account, or resets its password: npm run create-admin -- "Full Name" email password
import 'dotenv/config';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import connectdb from '../config/mongoose-connection.js';
import { admindb } from '../models/admin.js';

const [fullname, email, password] = process.argv.slice(2);
if (!fullname || !email?.includes('@') || !(password?.length >= 12)) {
    console.error('Use: npm run create-admin -- "Full Name" email password (at least 12 characters)');
    process.exit(1);
}

await connectdb();
await admindb.findOneAndUpdate({ email: email.toLowerCase() }, { fullname, password: await bcrypt.hash(password, 10) }, { upsert: true });
console.log(`${email} can now sign in to the team area`);
await mongoose.disconnect();
