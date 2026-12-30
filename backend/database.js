// Reuse one in-flight connection per backend instance. This is important on
// Vercel, where the first request may arrive during a cold start.
export function createDatabaseConnector({ client, env = process.env, logger = console, now = Date.now }) {
  let pending;
  let retryAt = 0;
  let lastFailure = false;
  const uri = () => env.MONGO_URI?.trim() || env.MONGODB_URI?.trim() || '';
  const configured = () => /^mongodb(?:\+srv)?:\/\/.+/.test(uri());

  const status = () => {
    if (client.connection.readyState === 1) return 'connected';
    if (!uri()) return 'not-configured';
    if (!configured()) return 'invalid-config';
    if (pending || client.connection.readyState === 2) return 'connecting';
    return lastFailure ? 'unavailable' : 'disconnected';
  };

  async function connect() {
    if (client.connection.readyState === 1) return true;
    if (!configured()) return false;
    if (pending) return pending;
    if (now() < retryAt) return false;
    pending = Promise.resolve()
      .then(() => client.connect(uri(), { serverSelectionTimeoutMS: 8000, connectTimeoutMS: 8000, maxPoolSize: 10 }))
      .then(() => {
        lastFailure = false;
        retryAt = 0;
        return client.connection.readyState === 1;
      })
      .catch(error => {
        lastFailure = true;
        retryAt = now() + 5000;
        // Do not log a URI, username, password or the driver error message.
        logger.error('MongoDB connection unavailable:', error?.name || 'ConnectionError');
        return false;
      })
      .finally(() => { pending = undefined; });
    return pending;
  }

  return { connect, status };
}

export const isAuthConfigured = (env = process.env) =>
  typeof env.JWT_SECRET === 'string' && env.JWT_SECRET.trim().length >= 32;

export function requireDatabase(database, { needsAuth = true, env = process.env } = {}) {
  return async (_req, res, next) => {
    if (needsAuth && !isAuthConfigured(env)) {
      return res.status(503).json({ success: false, error: 'Account sign-in is temporarily unavailable. Please try again later.' });
    }
    if (!(await database.connect())) {
      res.set('Retry-After', '5');
      return res.status(503).json({ success: false, error: 'The account database is temporarily unavailable. Please try again shortly.' });
    }
    next();
  };
}
