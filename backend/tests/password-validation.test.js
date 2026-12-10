import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { createApp } from '../src/app.js';

test('registration enforces the new minimum and bcrypt limit without changing legacy login', async (context) => {
  const origin = 'http://localhost:5173';
  const user = { id: 'account', email: 'account@example.test', fullName: 'Test Account' };
  const received = [];
  const signIn = (input) => {
    received.push(input.password);
    return { token: 'test-cookie', user };
  };
  const server = createApp({
    auth: { register: signIn, login: signIn },
    config: { origin, secure: false },
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(() => new Promise((resolve) => server.close(resolve)));

  const send = (password, action = 'register') =>
    fetch(`http://127.0.0.1:${server.address().port}/api/v1/auth/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin, 'X-SpendWise-Request': '1' },
      body: JSON.stringify({
        email: user.email, password, ...(action === 'register' && { fullName: user.fullName }),
      }),
    });

  const rejected = [
    ['😀'.repeat(14), /15 characters/],
    ['PasswordPassword', /commonly used/],
    ['a'.repeat(128), /too long/],
    ['😀'.repeat(19), /too long/],
    ['a'.repeat(15) + '\uD800', /valid text/],
  ];
  for (const [password, message] of rejected) {
    const response = await send(password);
    assert.equal(response.status, 400);
    assert.match((await response.json()).error.fields.password, message);
  }
  assert.deepEqual(received, []);

  const valid = [' snow violin 灯😀 !A9 ', 'river ox cedar!', '😀'.repeat(18)];
  for (const password of valid) assert.equal((await send(password)).status, 201);
  assert.deepEqual(received, valid);
  assert.equal((await send('old cedar ox', 'login')).status, 200);
  assert.equal(received.at(-1), 'old cedar ox');
});
