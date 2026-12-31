import 'dotenv/config';
import app from './app.js';
import connectdb from './config/mongoose-connection.js';
import { explainDatabaseError, settingProblems } from './config/settings.js';
import { startSettling } from './services/settle.js';

const problems = settingProblems();
if (problems.length) {
    problems.forEach((problem) => console.error(problem));
    process.exit(1);
}

const PORT = process.env.PORT || 3000;

try {
    await connectdb();
    startSettling();
    app.listen(PORT, () => console.log(`Payfikar is running on port ${PORT}`));
} catch (error) {
    console.error('Could not start.', explainDatabaseError(error));
    process.exit(1);
}
