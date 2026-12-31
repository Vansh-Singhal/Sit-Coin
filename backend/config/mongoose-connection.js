import mongoose from 'mongoose';
import debug from 'debug';

const dbgr = debug('development:mongoose-connection');

// Uses its own database, so data from the first version of the app is left alone.
const connectdb = async () => {
    await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.DB_NAME || 'payfikar', autoIndex: false, autoCreate: false });
    // Transactions need the collections and their unique indexes to exist first.
    await Promise.all(Object.values(mongoose.models).map(async (model) => {
        // The first release kept some short-lived records with an end date. Nothing has one now, and they break the unique indexes.
        await model.collection.deleteMany({ expireAt: { $type: 'date' } });
        await model.syncIndexes();
    }));
    dbgr('Connection to mongoDB successful');
};

export default connectdb;
