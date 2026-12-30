import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createDatabaseConnector, isAuthConfigured, requireDatabase } from '../backend/database.js';

test('missing and malformed configuration are distinguished; aliases preserve MONGO_URI priority', async () => {
  const env = {};
  const client = { connection: { readyState: 0 }, async connect(uri, options) {
    assert.equal(uri, 'mongodb://preferred/example');
    assert.equal(options.serverSelectionTimeoutMS, 8000);
    client.connection.readyState = 1;
  }};
  const db = createDatabaseConnector({ client, env });
  assert.equal(db.status(), 'not-configured');
  assert.equal(await db.connect(), false);
  env.MONGO_URI = 'not-a-uri';
  assert.equal(db.status(), 'invalid-config');
  assert.equal(await db.connect(), false);
  env.MONGO_URI = ' mongodb://preferred/example ';
  env.MONGODB_URI = 'mongodb://alias/example';
  assert.equal(await db.connect(), true);
  assert.equal(db.status(), 'connected');
});

test('simultaneous cold-start calls share one connection and reconnect after failure', async () => {
  const env = { MONGODB_URI: 'mongodb+srv://example.invalid/example' };
  let now = 0, attempts = 0, release;
  const logged = [];
  const client = { connection: { readyState: 0 }, async connect(uri) {
    assert.equal(uri, env.MONGODB_URI);
    attempts++;
    client.connection.readyState = 2;
    await new Promise(resolve => { release = resolve; });
    if (attempts === 1) {
      client.connection.readyState = 0;
      throw new Error('do not log a credential-bearing URI');
    }
    client.connection.readyState = 1;
  }};
  const db = createDatabaseConnector({ client, env, now: () => now, logger: { error: (...args) => logged.push(args.join(' ')) } });
  const a = db.connect(), b = db.connect();
  await Promise.resolve();
  assert.equal(db.status(), 'connecting');
  assert.equal(attempts, 1);
  release();
  assert.deepEqual(await Promise.all([a,b]), [false,false]);
  assert.equal(db.status(), 'unavailable');
  assert.equal(logged.length, 1);
  assert.ok(!logged[0].includes('credential-bearing'));
  assert.equal(await db.connect(), false);
  assert.equal(attempts, 1);
  now += 5000;
  const retry = db.connect();
  await Promise.resolve();
  release();
  assert.equal(await retry, true);
  assert.equal(db.status(), 'connected');
  assert.equal(await db.connect(), true);
  assert.equal(attempts, 2);
});

test('account handler is not entered until JWT and the database are ready', async t => {
  const env = {};
  let ready = false, connectedCalls = 0, handled = 0;
  const app = express();
  app.get('/protected', requireDatabase({ async connect() { connectedCalls++; return ready; } }, { env }), (_req,res) => {
    handled++; res.json({ success: true });
  });
  const server = app.listen(0);
  t.after(() => { server.closeAllConnections(); server.close(); });
  await new Promise(resolve => server.once('listening', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + '/protected';
  assert.equal(isAuthConfigured(env), false);
  assert.equal((await fetch(url)).status, 503);
  assert.equal(connectedCalls, 0);
  env.JWT_SECRET = 'test-only-32-character-secret-do-not-use';
  assert.equal(isAuthConfigured(env), true);
  const unavailable = await fetch(url);
  assert.equal(unavailable.status, 503);
  assert.equal(unavailable.headers.get('retry-after'), '5');
  assert.equal(handled, 0);
  ready = true;
  assert.equal((await fetch(url)).status, 200);
  assert.equal(handled, 1);
});
