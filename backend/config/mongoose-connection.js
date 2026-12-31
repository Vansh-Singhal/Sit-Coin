import mongoose from 'mongoose';
import debug from 'debug';

const dbgr = debug('development:mongoose-connection');

// Uses its own database, so data from the first version of the app is left alone.
const connectdb = async () => {
    await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.DB_NAME || 'payfikar' });
    // Transactions need the collections and their unique indexes to exist first.
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
    dbgr('Connection to mongoDB successful');
};

export default connectdb;
