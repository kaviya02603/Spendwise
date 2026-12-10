import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const chromePath = process.env.CHROME_PATH;
if (!chromePath) throw new Error('Set CHROME_PATH to the local Chromium executable.');
const base = process.env.SPENDWISE_TEST_ORIGIN ?? 'http://localhost:5173';
if (new URL(base).hostname !== 'localhost') throw new Error('Use a disposable application at localhost.');
const profile = await mkdtemp(join(tmpdir(), 'spendwise-browser-'));
const chrome = spawn(chromePath, [
  '--headless', '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check',
  `--user-data-dir=${profile}`, 'about:blank',
], { windowsHide: true, stdio: 'ignore' });

async function waitFor(check, description) {
  const deadline = Date.now() + 12_000;
  while (Date.now() < deadline) {
    const result = await check();
    if (result) return result;
    await delay(100);
  }
  throw new Error(`Timed out waiting for ${description}`);
}

let socket;
try {
  const [port] = await waitFor(async () => {
    try {
      return (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).trim().split(/\r?\n/);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }, 'Chromium DevTools');
  const [page] = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });

  let sequence = 0;
  const pending = new Map();
  socket.addEventListener('message', ({ data }) => {
    const response = JSON.parse(data);
    const callback = pending.get(response.id);
    if (!callback) return;
    pending.delete(response.id);
    callback(response);
  });
  function cdp(method, params) {
    return new Promise((resolve, reject) => {
      const id = ++sequence;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`DevTools timed out: ${method}`));
      }, 10_000);
      pending.set(id, ({ result, error }) => {
        clearTimeout(timer);
        if (error) reject(new Error(error.message));
        else resolve(result);
      });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evaluate(expression) {
    const { result, exceptionDetails } = await cdp('Runtime.evaluate', { expression, returnByValue: true });
    if (exceptionDetails) throw new Error(result.description ?? exceptionDetails.text);
    return result.value;
  }

  const viewport = (width) => cdp('Emulation.setDeviceMetricsOverride', {
    width, height: 900, deviceScaleFactor: 1, mobile: false,
  });
  const heading = (title) => waitFor(() => evaluate(
    `document.querySelector('h1')?.textContent === ${JSON.stringify(title)}`
  ), title);
  const noOverflow = async (width) => {
    await viewport(width);
    assert.equal(await evaluate('document.documentElement.scrollWidth <= window.innerWidth'), true, `No overflow at ${width}px`);
  };
  const fillsViewport = async (selector) => {
    assert.equal(await evaluate(`(() => {
      const bounds = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
      return bounds.width === document.documentElement.clientWidth && bounds.height >= innerHeight;
    })()`), true, `${selector} fills the viewport`);
  };
  const clickText = (selector, label) => waitFor(() => evaluate(`(() => {
    const target = [...document.querySelectorAll(${JSON.stringify(selector)})]
      .find((item) => item.textContent.trim() === ${JSON.stringify(label)} && !item.disabled);
    if (!target) return false;
    target.click();
    return true;
  })()`), label);
  const enterForm = (values, selector) => evaluate(`
    (() => {
      const form = document.querySelector(${JSON.stringify(selector)});
      for (const [key, value] of Object.entries(${JSON.stringify(values)})) form.elements.namedItem(key).value = value;
      form.requestSubmit();
    })()
  `);

  await viewport(1440);
  await cdp('Page.navigate', { url: base + '/register' });
  await heading('Create your account');
  await noOverflow(360);
  await fillsViewport('.auth-page');
  const credentials = {
    email: `${randomUUID()}@example.test`,
    password: randomBytes(24).toString('base64url'),
  };
  await enterForm({ fullName: 'Browser Fixture', ...credentials }, 'form');
  await heading('Category Management');
  await waitFor(() => evaluate('document.body.textContent.includes("Salary")'), 'seeded category tiles');
  await noOverflow(360);
  await noOverflow(768);
  await noOverflow(1440);
  await fillsViewport('.workspace');
  const selectTheme = (theme) => evaluate(`(() => {
    const select = document.querySelector('.workspace-theme select');
    select.value = ${JSON.stringify(theme)};
    select.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  const workspaceColor = () => evaluate('getComputedStyle(document.querySelector(".workspace")).backgroundColor');
  await selectTheme('light');
  const lightColor = await workspaceColor();
  await selectTheme('dark');
  await waitFor(async () => (await workspaceColor()) !== lightColor, 'dark palette');
  await cdp('Page.reload');
  await waitFor(() => evaluate(`performance.getEntriesByType('navigation')[0]?.type === 'reload'
    && document.querySelector('.workspace')?.dataset.theme === 'dark'
    && document.querySelector('h1')?.textContent === 'Category Management'`), 'theme survived reload');
  await selectTheme('system');
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
  await waitFor(async () => (await workspaceColor()) !== lightColor, 'system dark palette');
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await waitFor(async () => (await workspaceColor()) === lightColor, 'system light palette');
  await evaluate('document.querySelector(".workspace-desktop-toggle").click()');
  assert.equal(await evaluate('document.querySelector(".workspace").dataset.collapsed'), 'true');
  await noOverflow(360);
  await evaluate('document.querySelector(".workspace-mobile-toggle").click()');
  await waitFor(() => evaluate('document.activeElement?.getAttribute("aria-label") === "Categories"'), 'mobile navigation focus');
  await noOverflow(360);
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await waitFor(() => evaluate('document.activeElement?.getAttribute("aria-label") === "Open navigation"'), 'mobile navigation focus restored');
  await noOverflow(1440);
  await evaluate('document.querySelector(".workspace-desktop-toggle").click()');
  await evaluate('document.querySelector(".workspace-profile-button").click()');
  await waitFor(() => evaluate('document.querySelector(".workspace-profile").matches(":popover-open")'), 'account menu opens');
  assert.equal(await evaluate('document.querySelector(".workspace-profile p").textContent'), credentials.email);
  await evaluate('document.querySelector(".workspace-profile-button").click()');

  const totals = () => evaluate('[...document.querySelectorAll(".category-summary-card strong")].map(node => +node.textContent)');
  const expectTotals = (expected) => waitFor(async () => JSON.stringify(await totals()) === JSON.stringify(expected), 'summary totals');
  await expectTotals([15, 5, 10]);
  const firstIncome = () => evaluate('document.querySelector("#category-INCOME + .category-grid .category-name")?.textContent');
  assert.equal(await firstIncome(), 'Business');
  await clickText('.category-view-switch button', 'List');
  await waitFor(() => evaluate('document.querySelector(".category-grid")?.dataset.view === "list"'), 'list mode');
  await noOverflow(360);
  await noOverflow(768);
  await noOverflow(1440);
  await evaluate(`(() => {
    const sort = document.querySelector('.category-sort select');
    sort.value = 'desc';
    sort.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  assert.equal(await firstIncome(), 'Salary');
  assert.equal(await evaluate('!!document.querySelector("#category-INCOME + .category-grid .category-entry .lucide-banknote")'), true);
  await evaluate('document.querySelector("[aria-label=\\"View details for Salary\\"]").click()');
  await waitFor(() => evaluate('document.querySelector(".category-drawer[open] h3")?.textContent === "Salary"'), 'category details');
  assert.equal(await evaluate('document.activeElement?.getAttribute("aria-label")'), 'Close category details');
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await waitFor(() => evaluate('document.activeElement?.getAttribute("aria-label") === "View details for Salary"'), 'drawer focus restored');
  await clickText('.category-view-switch button', 'Grid');
  await waitFor(() => evaluate('document.querySelector(".category-grid")?.dataset.view === "grid"'), 'grid mode');
  const editor = 'dialog form';
  async function editCategory(name, icon) {
    await evaluate(`(() => {
      const nameInput = document.querySelector('#category-name');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(nameInput, ${JSON.stringify(name)});
      nameInput.dispatchEvent(new Event('input', { bubbles: true }));
      document.querySelector(${JSON.stringify('dialog [value="' + icon + '"]')}).click();
    })()`);
    await evaluate(`document.querySelector(${JSON.stringify(editor)}).requestSubmit()`);
  }
  const categoryAction = (label) => waitFor(() => evaluate(`(() => {
    const button = document.querySelector(${JSON.stringify('.category-entry [aria-label="' + label + '"]')});
    if (!button) return false;
    button.click();
    return true;
  })()`), label);
  await clickText('button', 'Add category');
  await waitFor(() => evaluate('document.activeElement?.id === "category-name"'), 'editor initial focus');
  await evaluate('document.querySelector("[aria-label=\\"Search icons\\"]").focus()');
  await cdp('Input.insertText', { text: 'no matching icon' });
  await waitFor(() => evaluate('document.querySelector(".category-icon-selection")?.textContent.includes("No icons match")'), 'icon search empty state');
  await evaluate('document.querySelector("[aria-label=\\"Clear icon search\\"]").click()');
  await cdp('Input.insertText', { text: 'school' });
  await waitFor(() => evaluate('document.querySelectorAll(".category-icon-options input").length === 1'), 'icon keyword search');
  await editCategory('Browser Workshop', 'education');
  await waitFor(() => evaluate('document.body.textContent.includes("Browser Workshop")'), 'saved category');
  await expectTotals([16, 5, 11]);
  await clickText('.category-filters button', 'Income');
  await waitFor(() => evaluate('document.querySelector(".category-result-count")?.textContent === "5 categories found"'), 'income filter');
  await expectTotals([16, 5, 11]);
  await clickText('.category-filters button', 'All');
  await waitFor(() => evaluate(`!new URLSearchParams(location.search).has('type')
    && document.querySelector('.category-result-count')?.textContent === '16 categories found'`), 'all categories restored');
  await evaluate('document.querySelector(".category-search input").focus()');
  await cdp('Input.insertText', { text: 'bRoWsEr WoRkShOp' });
  await waitFor(() => evaluate('document.querySelector(".category-result-count")?.textContent === "1 category found"'), 'debounced page search');
  await enterForm({ q: 'browser workshop' }, 'form[aria-label="Workspace search"]');
  await waitFor(() => evaluate(`new URLSearchParams(location.search).get('q') === 'browser workshop'
    && document.querySelector('.category-search input').value === 'browser workshop'
    && document.querySelectorAll('.category-entry').length === 1`), 'category search results');
  await categoryAction('Edit Browser Workshop');
  assert.equal(await evaluate('document.querySelector("#category-type").readOnly'), true);
  await editCategory('Browser Training', 'briefcase');
  await waitFor(() => evaluate('document.body.textContent.includes("No categories match")'), 'old category name excluded');
  await enterForm({ q: 'browser training' }, 'form[aria-label="Workspace search"]');
  await waitFor(() => evaluate('document.querySelector(".category-entry h3")?.textContent === "Browser Training"'), 'renamed category');
  await categoryAction('Archive Browser Training');
  await waitFor(() => evaluate('document.querySelector("dialog")?.open'), 'category confirmation');
  await clickText('dialog button', 'Cancel');
  await waitFor(() => evaluate('document.activeElement?.getAttribute("aria-label") === "Archive Browser Training"'), 'archive trigger focus');
  await categoryAction('Archive Browser Training');
  await clickText('dialog button', 'Archive category');
  await waitFor(() => evaluate('document.body.textContent.includes("No categories match")'), 'archived category excluded');
  await expectTotals([15, 5, 10]);
  await evaluate('document.querySelector("[aria-label=\\"Clear category search\\"]").click()');
  await waitFor(() => evaluate('document.querySelectorAll(".category-entry").length === 15'), 'search cleared');
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".category-entry")).animationName'), 'none');
  await clickText('button', 'Add category');
  await clickText('dialog button', 'Cancel');
  await waitFor(() => evaluate('!document.querySelector("dialog")'), 'reduced-motion editor close');
  await cdp('Emulation.setEmulatedMedia', { features: [] });

  await clickText('nav a', 'Income');
  await heading('Income Management');
  await waitFor(() => evaluate('!!document.querySelector(".ledger-add:enabled")'), 'income form ready');
  await clickText('button', 'Add income');
  const incomeForm = 'form[aria-label="Add record"], section[aria-label="Add record"] form';
  await waitFor(() => evaluate('!!document.querySelector(' + JSON.stringify(incomeForm) + ')'), 'income form');
  const categoryId = await evaluate(`
    [...document.querySelector('[aria-label="Add record"] select').options]
      .find((option) => option.text === 'Salary').value
  `);
  await enterForm({
    description: 'Browser salary', categoryId, occurredOn: '2026-12-09', amount: '500.25',
  }, incomeForm);
  await waitFor(() => evaluate('document.querySelector(".ledger-link")?.textContent === "Browser salary"'), 'stored income');
  await clickText('nav a', 'Transactions');
  await heading('Transaction History');
  await waitFor(() => evaluate('document.querySelector(".ledger-link")?.textContent === "Browser salary"'), 'shared ledger');
  await enterForm({ scope: 'transactions', q: 'browser salary' }, 'form[aria-label="Workspace search"]');
  await waitFor(() => evaluate('location.search.includes("browser+salary") && !!document.querySelector(".ledger-link")'), 'workspace transaction search');
  await clickText('.ledger-link', 'Browser salary');
  await waitFor(() => evaluate('document.querySelector(".category-drawer[open] h3")?.textContent === "Browser salary"'), 'transaction details');
  await clickText('dialog button', 'Edit transaction');
  await waitFor(() => evaluate('!!document.querySelector("form[aria-label=\\"Edit record\\"]")'), 'transaction editor from drawer');
  await enterForm({ amount: '10000.00' }, 'form[aria-label="Edit record"]');
  await waitFor(() => evaluate('document.querySelector(".ledger-amount")?.textContent === "₹10,000.00"'), 'updated income');
  await evaluate('document.documentElement.dataset.beforeLedgerReload = "true"');
  await cdp('Page.reload');
  await waitFor(() => evaluate(`!document.documentElement.dataset.beforeLedgerReload
    && document.querySelector('.ledger-amount')?.textContent === '₹10,000.00'`), 'ledger persistence');
  await clickText('button', 'Clear filters');
  await noOverflow(360);
  await noOverflow(768);
  await noOverflow(1440);

  async function openModule(label, title) {
    await noOverflow(1440);
    await clickText('nav a', label);
    await heading(title);
    await waitFor(() => evaluate('!document.body.textContent.includes("Loading…")'), title + ' data');
    assert.equal(await evaluate('!document.querySelector(".error[role=alert]")'), true);
    await noOverflow(360);
  }
  async function addRecord(button, fields, categoryName) {
    await waitFor(() => evaluate(`[...document.querySelectorAll('button:enabled')].some(button => button.textContent.trim() === ${JSON.stringify(button)})`), 'add button ready');
    await clickText('button', button);
    await waitFor(() => evaluate('!!document.querySelector(' + JSON.stringify(incomeForm) + ')'), 'record form');
    if (categoryName) {
      fields.categoryId = await evaluate(`
        [...document.querySelector('[aria-label="Add record"] [name="categoryId"]').options]
          .find((option) => option.text === ${JSON.stringify(categoryName)}).value
      `);
    }
    await enterForm(fields, incomeForm);
    await waitFor(() => evaluate('document.body.textContent.includes("Saved.") || document.body.textContent.includes("Transaction added.")'), button + ' saved');
  }

  await openModule('Expenses', 'Expense Management');
  await addRecord('Add expense', { description: 'Browser groceries', occurredOn: '2026-12-09', amount: '12.50' }, 'Groceries');
  await waitFor(() => evaluate('document.body.textContent.includes("Browser groceries")'), 'stored expense');
  await evaluate('document.querySelector("[aria-label=\\"Edit Browser groceries\\"]").click()');
  await enterForm({ amount: '3000.00' }, 'form[aria-label="Edit record"]');
  await waitFor(() => evaluate('document.querySelector(".ledger-amount")?.textContent === "₹3,000.00"'), 'updated expense');
  await openModule('Transactions', 'Transaction History');
  await waitFor(() => evaluate('[...document.querySelectorAll(".ledger-sr-only")].some(node => node.textContent === "₹7,000.00")'), 'exact net balance');
  await waitFor(() => evaluate('document.querySelectorAll(".ledger-charts .recharts-surface").length === 2'), 'live transaction charts');
  await clickText('.ledger-chart summary', 'Comparison values');
  assert.equal(await evaluate('document.querySelector(".ledger-chart details[open]").textContent.includes("₹10,000.00")'), true);
  const privateTestUrl = process.env.SPENDWISE_TEST_DATABASE_URL;
  if (privateTestUrl) {
    const url = new URL(privateTestUrl);
    assert.ok(url.hostname === '127.0.0.1' && url.pathname.endsWith('_test'));
    const require = createRequire(new URL('../../backend/package.json', import.meta.url));
    const { Client } = require('pg');
    const db = new Client({ connectionString: url.href });
    await db.connect();
    const setPrivacy = (enabled) => db.query(`UPDATE user_settings s SET privacy_mode = $1
      FROM users u WHERE u.id = s.user_id AND u.email = $2`, [enabled, credentials.email]);
    try {
      await setPrivacy(true);
      await cdp('Page.reload');
      await waitFor(() => evaluate('document.querySelector(".ledger-amount")?.textContent.includes("••••")'), 'masked ledger amounts');
      assert.equal(await evaluate('!document.querySelector(".ledger-charts")'), true);
      assert.equal(await evaluate('!document.body.textContent.includes("₹7,000.00")'), true);
      await evaluate('document.querySelector("[aria-label=\\"Edit Browser salary\\"]").click()');
      assert.equal(await evaluate('document.querySelector("dialog [name=amount]").value'), '');
      await clickText('dialog button', 'Cancel');
      await waitFor(() => evaluate('!document.querySelector("dialog")'), 'masked editor closes');
    } finally {
      await setPrivacy(false);
      await db.end();
    }
  }
  await openModule('Expenses', 'Expense Management');
  await waitFor(() => evaluate('document.querySelector(".ledger-amount")?.textContent === "₹3,000.00"'), 'unmasked expense');
  await evaluate('document.querySelector("[aria-label=\\"Delete Browser groceries\\"]").click()');
  await clickText('dialog button', 'Delete transaction');
  await waitFor(() => evaluate('document.body.textContent.includes("No matching transactions")'), 'deleted expense');
  await addRecord('Add expense', { description: 'Browser groceries', occurredOn: '2026-12-09', amount: '12.50' }, 'Groceries');
  await openModule('Budgets', 'Budget Management');
  await addRecord('Add budget', { month: '2026-12', limitAmount: '50.00' }, 'Groceries');
  await waitFor(() => evaluate('document.body.textContent.includes("25.00%")'), 'budget usage');
  await openModule('Goals', 'Financial Goals');
  await addRecord('Add goal', { title: 'Browser reserve', targetAmount: '100.00' });
  await waitFor(() => evaluate('document.body.textContent.includes("Browser reserve")'), 'stored goal');
  await clickText('main a', 'Allocate');
  await heading('Savings Management');
  await waitFor(() => evaluate(`document.querySelector('[name="goalId"]')?.selectedOptions[0]?.textContent === "Browser reserve"`), 'selected goal');
  await enterForm({ amount: '20.00', occurredOn: '2026-12-09' }, incomeForm);
  await waitFor(() => evaluate('document.body.textContent.includes("Reserved savings")'), 'stored savings movement');
  await openModule('Goals', 'Financial Goals');
  await waitFor(() => evaluate('document.body.textContent.includes("20.00%")'), 'goal progress');
  await evaluate('document.querySelector(".workspace-profile-button").click()');
  await clickText('.workspace-profile button', 'Sign out');
  await heading('Welcome Back!');
  await enterForm({ ...credentials, password: randomBytes(24).toString('base64url') }, 'form');
  await waitFor(() => evaluate(`
    document.body.textContent.includes("Invalid email or password")
      && document.querySelector('form button[type="submit"]:enabled')
      && true
  `), 'credential error and enabled sign-in form');
  await enterForm(credentials, 'form');
  await heading('Category Management');
  await evaluate('document.documentElement.dataset.beforeAuthReload = "true"');
  await cdp('Page.reload');
  await waitFor(() => evaluate('!document.documentElement.dataset.beforeAuthReload'), 'new document after reload');
  await heading('Category Management');
  await evaluate('document.querySelector(".workspace-profile-button").click()');
  await clickText('.workspace-profile button', 'Sign out');
  await heading('Welcome Back!');
  await cdp('Page.navigate', { url: base + '/categories' });
  await heading('Welcome Back!');
  await waitFor(() => evaluate('location.pathname === "/login"'), 'protected route redirect');
  console.log('PASS: live registration, failed and successful login, session restoration, logout, protected navigation, and responsive finance workflows.');
} finally {
  socket?.close();
  chrome.kill();
}
