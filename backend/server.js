import 'dotenv/config';
import app from './app.js';
import connectdb from './config/mongoose-connection.js';
import { startSettling } from './services/settle.js';

for (const name of ['MONGODB_URI', 'JWT_KEY']) {
    if (!process.env[name]) {
        console.error(`${name} is missing. Copy .env.example to .env and fill it in.`);
        process.exit(1);
    }
}

const PORT = process.env.PORT || 3000;

try {
    await connectdb();
    startSettling();
    app.listen(PORT, () => console.log(`Payfikar is running on port ${PORT}`));
} catch (error) {
    console.error('Could not start:', error.message);
    process.exit(1);
}
