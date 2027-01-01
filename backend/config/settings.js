// Databases for development and tests are named for it, such as payfikar_dev.
export const isDevDatabase = (name) => /.+_(dev|test)$/.test(name ?? '');

// Where photos go, so pictures from development never mix with the live ones.
export const photoFolder = (env = process.env) => env.CLOUDINARY_FOLDER || (isDevDatabase(env.DB_NAME) ? 'payfikar-dev' : 'payfikar');

// Finds missing or unusable settings before they turn into confusing errors.
export const settingProblems = (env = process.env) => {
    const problems = [];
    const uri = env.MONGODB_URI ?? '';
    if (!uri) problems.push('MONGODB_URI is missing. Copy it from Atlas: Connect, then Drivers.');
    else if (!/^mongodb(\+srv)?:\/\//.test(uri)) problems.push('MONGODB_URI must start with mongodb+srv:// or mongodb://. Check for quotes or spaces around it.');
    else if (/[<>]/.test(uri)) problems.push('MONGODB_URI still has a placeholder like <db_password>. Replace it, brackets included.');

    if (!env.JWT_KEY) problems.push('JWT_KEY is missing. Set it to a long random value.');
    else if (env.NODE_ENV === 'production' && env.JWT_KEY.length < 32) problems.push('JWT_KEY is too short. Use at least 32 random characters, or someone could guess it and sign in as anyone.');
    return problems;
};

// Turns the usual Atlas connection errors into what to do about them.
export const explainDatabaseError = (error) => {
    const text = `${error.message} ${error.reason?.message ?? ''}`;
    if (/bad auth|authentication failed/i.test(text)) {
        return 'Atlas refused the user name or password in MONGODB_URI. Use the database user from Database Access, not your Atlas login. Letters and numbers only are safest, because symbols like @ or / must be encoded.';
    }
    if (/ENOTFOUND|querySrv|EBADNAME|ENODATA/i.test(text)) return 'The server name in MONGODB_URI does not exist. Copy the address from Atlas again.';
    if (/whitelist|ServerSelection|timed out|ECONNREFUSED|tlsv1|ssl/i.test(`${error.name} ${text}`)) {
        return 'Could not reach the database. In Atlas, open Network Access and allow 0.0.0.0/0, then wait a minute. On Railway, a Limited Trial also blocks this connection.';
    }
    return text.trim();
};
