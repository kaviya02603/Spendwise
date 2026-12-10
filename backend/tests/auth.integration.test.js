import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomBytes, randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { createApp } from '../src/app.js';
import { createAuthService } from '../src/auth/service.js';

const connectionString = process.env.TEST_DATABASE_URL;

test('registration seeds isolated categories and logout revokes only the selected session', {
  skip: !connectionString && 'TEST_DATABASE_URL is required for PostgreSQL integration',
}, async (context) => {
  const { PrismaClient } = await import('../src/generated/prisma/client.ts');
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  context.after(() => db.$disconnect());

  const origin = 'https://spendwise.example.test';
  const auth = await createAuthService(db, randomBytes(48).toString('base64url'));
  const server = createApp({ auth, config: { origin, secure: true } }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(() => new Promise((resolve) => server.close(resolve)));

  const base = `http://127.0.0.1:${server.address().port}/api/v1/auth`;
  const password = randomBytes(24).toString('base64url');
  const email = `${randomUUID()}@example.test`;
  const post = (path, body, headers = {}) => fetch(base + path, {
    method: 'POST', headers: {
      'Content-Type': 'application/json', Origin: origin, 'X-SpendWise-Request': '1', ...headers,
    },
    body: JSON.stringify(body),
  });

  const rejected = await post('/register', { fullName: 'First Account', email, password, role: 'admin' });
  assert.equal(rejected.status, 400);
  assert.equal((await rejected.json()).error.code, 'VALIDATION_ERROR');
  const registration = await post('/register', { fullName: 'First Account', email, password });
  assert.equal(registration.status, 201);
  const cookie = registration.headers.get('set-cookie');
  assert.match(cookie, /^__Host-spendwise=/);
  assert.match(cookie, /; HttpOnly/);
  assert.match(cookie, /; Secure/);
  assert.match(cookie, /; SameSite=Strict/);
  const first = cookie.split(';')[0];
  const { data: registered } = await registration.json();
  assert.deepEqual(Object.keys(registered).sort(), ['email', 'fullName', 'id']);
  assert.equal(await db.category.count({ where: { userId: registered.id } }), 15);
  assert.equal(await db.userSettings.count({ where: { userId: registered.id } }), 1);

  const duplicate = await post('/register', { fullName: 'First Account', email: email.toUpperCase(), password });
  assert.equal(duplicate.status, 409);
  assert.equal(await db.category.count({ where: { userId: registered.id } }), 15);
  const secondLogin = await post('/login', { email, password });
  assert.equal(secondLogin.status, 200);
  const second = secondLogin.headers.get('set-cookie').split(';')[0];

  const me = (Cookie) => fetch(base + '/me', { headers: { Cookie } });
  assert.equal((await me(first)).status, 200);
  assert.equal((await me('__Host-spendwise=invalid-token')).status, 401);
  assert.equal((await post('/logout', {}, { Cookie: first, Origin: 'https://other.example.test' })).status, 403);
  assert.equal((await post('/logout', {}, { Cookie: first })).status, 204);
  assert.equal((await me(first)).status, 401);
  assert.equal((await me(second)).status, 200);
  await db.session.updateMany({
    where: { userId: registered.id },
    data: { expiresAt: new Date(Date.now() - 1000) },
  });
  assert.equal((await me(second)).status, 401);

  let rolledBackUserId;
  const rollbackAuth = await createAuthService({
    $transaction: (operation) => db.$transaction(async (tx) => {
      const result = await operation(tx);
      rolledBackUserId = result.user.id;
      assert.equal(await tx.category.count({ where: { userId: rolledBackUserId } }), 15);
      throw new Error('Forced signup rollback');
    }),
  }, randomBytes(48).toString('base64url'));
  await assert.rejects(rollbackAuth.register({
    fullName: 'Rollback fixture', email: `${randomUUID()}@example.test`, password,
  }), /Forced signup rollback/);
  assert.ok(rolledBackUserId);
  assert.equal(await db.user.count({ where: { id: rolledBackUserId } }), 0);
  assert.equal(await db.userSettings.count({ where: { userId: rolledBackUserId } }), 0);
  assert.equal(await db.session.count({ where: { userId: rolledBackUserId } }), 0);
  assert.equal(await db.category.count({ where: { userId: rolledBackUserId } }), 0);
});
