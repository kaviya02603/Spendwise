import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomBytes, randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { createApp } from '../src/app.js';
import { createAuthService } from '../src/auth/service.js';

const connectionString = process.env.TEST_DATABASE_URL;

test('category, ledger, budget, savings and goal flows reconcile and isolate accounts', {
  skip: !connectionString && 'TEST_DATABASE_URL is required for PostgreSQL integration',
}, async (context) => {
  const { PrismaClient } = await import('../src/generated/prisma/client.ts');
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  context.after(() => db.$disconnect());
  const origin = 'https://spendwise.example.test';
  const auth = await createAuthService(db, randomBytes(48).toString('base64url'));
  const server = createApp({ auth, db, config: { origin, secure: true } }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(() => new Promise((resolve) => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}/api/v1`;

  async function request(path, status, { method = 'GET', body, cookie, key } = {}) {
    const headers = { Origin: origin, 'X-SpendWise-Request': '1' };
    if (cookie) headers.Cookie = cookie;
    if (key) headers['Idempotency-Key'] = key;
    if (body) headers['Content-Type'] = 'application/json';
    const response = await fetch(base + path, { method, headers, body: body && JSON.stringify(body) });
    const payload = response.status === 204 ? null : await response.json();
    assert.equal(response.status, status, `${method} ${path}: ${JSON.stringify(payload)}`);
    if (status === 204) assert.equal(await response.text(), '');
    return { ...payload, cookie: response.headers.get('set-cookie')?.split(';')[0] };
  }

  async function register() {
    const password = randomBytes(24).toString('base64url');
    return request('/auth/register', 201, { method: 'POST', body: {
      fullName: 'Fixture Account', email: `${randomUUID()}@example.test`, password,
    } });
  }

  const a = (await register()).cookie;
  const b = (await register()).cookie;
  const get = (path, cookie = a, status = 200) => request(path, status, { cookie });
  const create = (path, body, { cookie = a, status = 201, key = randomUUID() } = {}) =>
    request(path, status, { method: 'POST', body, cookie, key });
  const change = (path, body, { cookie = a, status = 200 } = {}) =>
    request(path, status, { method: 'PATCH', body, cookie });
  const remove = (path, { cookie = a, status = 204 } = {}) =>
    request(path, status, { method: 'DELETE', cookie });

  await request('/categories', 401);
  const { data: categories } = await get('/categories');
  assert.equal(categories.length, 15);
  assert.ok(categories.every(({ icon }) => icon));
  assert.deepEqual(categories.filter((row) => row.type === 'INCOME').map((row) => row.name).sort(),
    ['Business', 'Freelancing', 'Investment Income', 'Other Income', 'Salary']);
  assert.deepEqual(categories.filter((row) => row.type === 'EXPENSE').map((row) => row.name).sort(),
    ['Bills and Utilities', 'Education', 'Entertainment', 'Food', 'Groceries', 'Healthcare', 'Other Expenses', 'Rent', 'Shopping', 'Transportation']);
  await get('/categories?type=OTHER', a, 400);
  await get('/categories?q=' + 'a'.repeat(81), a, 400);
  await create('/categories', { name: 'Wrong owner', type: 'EXPENSE', userId: randomUUID() }, { status: 400 });
  await change('/categories/not-an-id', { name: 'Invalid ID' }, { status: 400 });
  await create('/categories', { name: '   ', type: 'EXPENSE' }, { status: 400 });
  await create('/categories', { name: 'Invalid type', type: 'OTHER' }, { status: 400 });
  await create('/categories', { name: 'Invalid icon', type: 'EXPENSE', icon: 'unsupported' }, { status: 400 });
  const income = categories.find((row) => row.name === 'Salary');
  const expense = categories.find((row) => row.name === 'Food');
  const { data: custom } = await create('/categories', { name: 'Workshop', type: 'EXPENSE', icon: 'education' });
  await create('/categories', { name: 'workshop', type: 'EXPENSE' }, { status: 409 });
  await create('/categories', { name: 'Workshop', type: 'EXPENSE' }, { cookie: b });
  const duplicateRace = await Promise.all(['Racing Category', 'racing category'].map((name) =>
    fetch(base + '/categories', {
      method: 'POST',
      headers: { Cookie: a, Origin: origin, 'X-SpendWise-Request': '1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, type: 'EXPENSE' }),
    })));
  assert.deepEqual(duplicateRace.map(({ status }) => status).sort(), [201, 409]);
  await Promise.all(duplicateRace.map((response) => response.json()));
  assert.equal((await get('/categories?q=rAcInG&type=EXPENSE')).data.length, 1);
  assert.deepEqual((await get('/categories?q=racing', b)).data, []);
  await create('/categories', { name: '100%_literal', type: 'EXPENSE' });
  assert.deepEqual((await get('/categories?q=%25_')).data.map(({ name }) => name), ['100%_literal']);
  assert.equal((await fetch(base + '/categories/' + custom.id, { method: 'DELETE', headers: { Cookie: a, Origin: origin } })).status, 403);
  await change(`/categories/${custom.id}`, { name: 'Private category' }, { cookie: b, status: 404 });
  await change(`/categories/${custom.id}`, { type: 'INCOME' }, { status: 400 });
  const { data: renamed } = await change(`/categories/${custom.id}`, { name: 'Training', icon: 'briefcase' });
  assert.equal(renamed.id, custom.id);
  assert.equal(renamed.icon, 'briefcase');
  await remove(`/categories/${custom.id}`, { cookie: b, status: 404 });

  const earned = {
    type: 'INCOME', categoryId: income.id, amount: '100.10', description: 'Payday',
    occurredOn: '2026-12-01',
  };
  const key = randomUUID();
  const { data: pay } = await create('/transactions', earned, { key });
  assert.equal((await create('/transactions', earned, { key })).data.id, pay.id);
  await create('/transactions', { ...earned, amount: '200' }, { key, status: 409 });
  await create('/transactions', earned, { cookie: b, status: 404 });
  await create('/transactions', { ...earned, amount: '0.001' }, { status: 400 });
  await create('/transactions', { ...earned, occurredOn: '2026-02-30' }, { status: 400 });
  await create('/transactions', { ...earned, userId: randomUUID() }, { status: 400 });
  await get(`/transactions/${pay.id}`, b, 404);
  await change(`/transactions/${pay.id}`, { amount: '1' }, { cookie: b, status: 404 });
  await remove(`/transactions/${pay.id}`, { cookie: b, status: 404 });

  const bill = {
    type: 'EXPENSE', categoryId: expense.id, amount: '30.05', description: 'Lunch',
    occurredOn: '2026-12-05',
  };
  const { data: debit } = await create('/transactions', bill);
  const { data: archivedDebit } = await create('/transactions', { ...bill, amount: '1', categoryId: custom.id });
  await remove(`/categories/${custom.id}`);
  assert.deepEqual((await get('/categories?q=Training')).data, []);
  await create('/transactions', { ...bill, categoryId: custom.id }, { status: 400 });
  assert.equal((await get(`/transactions/${archivedDebit.id}`)).data.category.name, 'Training');
  await remove(`/transactions/${archivedDebit.id}`);

  const { data: racingCategory } = await create('/categories', { name: 'Archive race', type: 'EXPENSE' });
  const racingWrite = fetch(base + '/transactions', {
    method: 'POST',
    headers: {
      Cookie: a, Origin: origin, 'X-SpendWise-Request': '1',
      'Content-Type': 'application/json', 'Idempotency-Key': randomUUID(),
    },
    body: JSON.stringify({ ...bill, categoryId: racingCategory.id }),
  });
  const [racingResponse] = await Promise.all([racingWrite, remove('/categories/' + racingCategory.id)]);
  const racingBody = await racingResponse.json();
  assert.ok([201, 400].includes(racingResponse.status));
  if (racingResponse.status === 201) {
    const historical = await get('/transactions/' + racingBody.data.id);
    assert.equal(historical.data.category.archived, true);
    await remove('/transactions/' + historical.data.id);
  }
  await create('/transactions', { ...bill, categoryId: racingCategory.id }, { status: 400 });

  const search = await get('/transactions?type=EXPENSE&q=lunch&from=2026-12-01&to=2026-12-31&pageSize=1');
  assert.equal(search.meta.total, 1);
  assert.equal(search.data[0].id, debit.id);
  assert.equal((await get('/transactions', b)).meta.total, 0);

  const fixtureIncome = { ...earned, amount: '10000.00', description: 'Reconciliation Salary', occurredOn: '2026-11-02' };
  const { data: bIncomeCategories } = await get('/categories?type=INCOME', b);
  const { data: bExpenseCategories } = await get('/categories?type=EXPENSE', b);
  const { data: bIncome } = await create('/transactions', { ...fixtureIncome, categoryId: bIncomeCategories[0].id }, { cookie: b });
  const { data: bExpense } = await create('/transactions', {
    ...bill, categoryId: bExpenseCategories[0].id, amount: '3000.00',
    occurredOn: fixtureIncome.occurredOn, description: 'Reconciliation expense',
  }, { cookie: b });
  const monthFilter = '/transactions?from=2026-11-01&to=2026-11-30';
  const exact = await get(monthFilter, b);
  assert.deepEqual(exact.meta.period, { income: '10000.00', expenses: '3000.00', balance: '7000.00' });
  assert.deepEqual(exact.meta.months, [{ month: '2026-11', income: '10000.00', expenses: '3000.00' }]);
  assert.equal((await get(monthFilter + '&sort=highest&pageSize=1', b)).data[0].id, bIncome.id);
  assert.equal((await get(monthFilter + '&sort=highest&pageSize=1&page=2', b)).data[0].id, bExpense.id);
  assert.equal((await get(monthFilter + '&sort=lowest', b)).data[0].id, bExpense.id);
  const dateTie = await get(monthFilter + '&pageSize=1', b);
  const nextTie = await get(monthFilter + '&pageSize=1&page=2', b);
  assert.deepEqual([dateTie.data[0].id, nextTie.data[0].id], [bIncome.id, bExpense.id].sort().reverse());
  assert.equal((await get(monthFilter + '&type=INCOME&q=SALARY', b)).meta.period.expenses, '0.00');
  assert.equal((await get(monthFilter + '&q=%25_', b)).meta.period.balance, '0.00');
  assert.equal((await get(monthFilter, a)).meta.total, 0);
  await get('/transactions?sort=invalid', b, 400);
  await get('/transactions?from=2026-11-30&to=2026-11-01', b, 400);
  const { data: fixtureUser } = await get('/auth/me', b);
  await db.userSettings.update({ where: { userId: fixtureUser.id }, data: { privacyMode: true } });
  assert.equal((await get(monthFilter, b)).meta.privacyMode, true);
  assert.equal((await get(monthFilter, a)).meta.privacyMode, false);
  await change('/transactions/' + bIncome.id, { amount: '9000.00' }, { cookie: b });
  assert.equal((await get(monthFilter, b)).meta.period.balance, '6000.00');
  await remove('/transactions/' + bExpense.id, { cookie: b });
  assert.equal((await get(monthFilter, b)).meta.period.balance, '9000.00');
  await remove('/transactions/' + bIncome.id, { cookie: b });
  assert.equal((await get(monthFilter, b)).meta.period.balance, '0.00');

  const budget = { categoryId: expense.id, month: '2026-12', limitAmount: '50.00' };
  const { data: cap } = await create('/budgets', budget);
  assert.equal(cap.spent, '30.05');
  assert.equal(cap.remaining, '19.95');
  assert.equal(cap.usagePercent, '60.10');
  await create('/budgets', budget, { status: 409 });
  await create('/budgets', { ...budget, categoryId: income.id }, { status: 400 });
  await change(`/budgets/${cap.id}`, { limitAmount: '42' }, { cookie: b, status: 404 });
  await change(`/transactions/${debit.id}`, { amount: '30.10' });
  assert.equal((await get('/budgets?month=2026-12')).data[0].spent, '30.10');

  const { data: goal } = await create('/goals', { title: 'Emergency reserve', targetAmount: '100.00' });
  const movement = { goalId: goal.id, amount: '40.00', direction: 'ALLOCATE', occurredOn: '2026-12-06' };
  await create('/savings', movement, { cookie: b, status: 404 });
  const attempts = await Promise.all([1, 2].map(async () => {
    const response = await fetch(base + '/savings', {
      method: 'POST',
      headers: {
        Cookie: a, Origin: origin, 'X-SpendWise-Request': '1', 'Content-Type': 'application/json',
        'Idempotency-Key': randomUUID(),
      },
      body: JSON.stringify(movement),
    });
    await response.text();
    return response.status;
  }));
  assert.deepEqual(attempts.sort(), [201, 409]);
  assert.equal((await get('/goals')).data[0].progressPercent, '40.00');
  assert.equal((await get('/savings')).meta.trend[0].reserved, '40.00');
  await change(`/transactions/${pay.id}`, { amount: '60' }, { status: 409 });
  await remove(`/transactions/${pay.id}`, { status: 409 });
  await create('/savings', { ...movement, amount: '41', direction: 'WITHDRAW' }, { status: 409 });
  const { data: withdrawal } = await create('/savings', { ...movement, amount: '10', direction: 'WITHDRAW' });
  assert.equal((await get('/goals')).data[0].saved, '30.00');
  await remove(`/savings/${withdrawal.id}`, { cookie: b, status: 404 });
  await remove(`/savings/${withdrawal.id}`);
  assert.equal((await get('/goals')).data[0].saved, '40.00');
  await remove(`/goals/${goal.id}`);
  assert.equal((await get('/goals')).data[0].archived, true);
  await create('/savings', movement, { status: 409 });
  await remove(`/budgets/${cap.id}`);
  assert.deepEqual((await get('/budgets')).data, []);
});
