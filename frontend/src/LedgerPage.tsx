import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, CalendarDays, ChartPie, List, Pencil, Plus, Search, SlidersHorizontal, Trash2, Wallet } from 'lucide-react';
import { categoryIcon } from './categoryIcons';
import { TransactionDelete, TransactionDetails, TransactionEditor } from './TransactionDialogs';
import { useCategories } from './useCategories';
import type { CategoryType } from './useCategories';
import { directionLabel, moneyLabel, useLedger } from './useLedger';
import type { LedgerResult, Transaction } from './useLedger';
import './LedgerPage.css';

const LedgerCharts = lazy(() => import('./LedgerCharts').then(({ LedgerCharts }) => ({ default: LedgerCharts })));
const sorts = [
  ['newest', 'Newest date'], ['oldest', 'Oldest date'],
  ['highest', 'Highest amount'], ['lowest', 'Lowest amount'],
];
type Action = { kind: 'add' } | { kind: 'details' | 'edit' | 'delete'; row: Transaction };
type Change = (name: string, value: string) => void;
type TableAction = (kind: 'details' | 'edit' | 'delete', row: Transaction, button: HTMLButtonElement) => void;

function AnimatedMoney({ amount, hidden }: { amount: string; hidden: boolean }) {
  const [display, setDisplay] = useState(() =>
    hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? amount : '0.00');
  useEffect(() => {
    if (hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const [whole, fraction = ''] = amount.replace(/^-/, '').split('.');
    const cents = BigInt(whole + fraction.padEnd(2, '0'));
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const progress = Math.min(1000, Math.floor((now - start) * 1000 / 300));
      const value = String(cents * BigInt(progress) / 1000n).padStart(3, '0');
      setDisplay((amount.startsWith('-') ? '-' : '') + value.slice(0, -2) + '.' + value.slice(-2));
      if (progress < 1000) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [amount, hidden]);
  return <><span className="ledger-sr-only">{moneyLabel(amount, hidden)}</span>
    <span aria-hidden="true">{moneyLabel(display, hidden)}</span></>;
}

function LedgerSummary({ meta, type }: { meta: LedgerResult['meta']; type?: CategoryType }) {
  const { period, summary, breakdown, total, privacyMode } = meta;
  const income = type === 'INCOME';
  const side = income ? 'income' : 'expenses';
  const entries = type ? [
    { label: `Total ${side} · selected period`, amount: period[side], icon: income ? ArrowDownLeft : ArrowUpRight },
    { label: `This month’s ${side}`, amount: summary?.current, icon: CalendarDays },
    { label: 'Matching transactions', value: total.toLocaleString('en-IN'), icon: List },
    { label: income ? 'Highest income category' : 'Highest spending category',
      value: privacyMode ? 'Hidden' : breakdown[0]?.name ?? '—', amount: privacyMode ? undefined : breakdown[0]?.amount, icon: ChartPie },
  ] : [
    { label: 'Income · selected period', amount: period.income, icon: ArrowDownLeft },
    { label: 'Expenses · selected period', amount: period.expenses, icon: ArrowUpRight },
    { label: 'Net balance · selected period', amount: period.balance, icon: Wallet },
    { label: 'Matching transactions', value: total.toLocaleString('en-IN'), icon: List },
  ];
  return <section className="ledger-summary" aria-label="Ledger totals">
    {entries.map(({ label, value, amount, icon: Icon }) => <article className="ledger-panel" key={label}>
      <span className="ledger-symbol"><Icon size={19} aria-hidden="true" /></span>
      <h2>{label}</h2>
      {value !== undefined && <strong className="ledger-metric">{value}</strong>}
      {amount !== undefined && <strong className={value === undefined ? 'ledger-metric' : 'ledger-metric-secondary'}>
        <AnimatedMoney key={amount} amount={amount} hidden={privacyMode} />
      </strong>}
    </article>)}
  </section>;
}

function LedgerFilters({ params, type, categories, change, clear }: {
  params: URLSearchParams;
  type?: CategoryType;
  categories: LedgerResult['meta']['categories'];
  change: Change;
  clear: () => void;
}) {
  const direction = type || params.get('type') || '';
  const currentCategory = params.get('categoryId') ?? '';
  const categoryChoices = categories.filter((category) => !direction || category.type === direction);
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  return <section className="ledger-panel ledger-filters" aria-label="Transaction filters">
    <div className="ledger-filter-head"><SlidersHorizontal size={18} aria-hidden="true" /><h2>Filters</h2>
      <button type="button" onClick={clear}>Clear filters</button>
    </div>
    <div className="ledger-filter-grid">
      <label>Search transactions
        <span className="ledger-search-input"><Search size={17} aria-hidden="true" />
          <input name="q" type="search" maxLength={100} placeholder="Search by description"
            value={params.get('q') ?? ''} onChange={(event) => change('q', event.currentTarget.value)} />
        </span>
      </label>
      {!type && <label>Type <select value={direction} onChange={(event) => change('type', event.currentTarget.value)}>
        <option value="">All types</option><option value="INCOME">Income</option><option value="EXPENSE">Expense</option>
      </select></label>}
      <label>Category <select value={currentCategory} onChange={(event) => change('categoryId', event.currentTarget.value)}>
        <option value="">All categories</option>
        {currentCategory && !categoryChoices.some(({ id }) => id === currentCategory) &&
          <option value={currentCategory}>Selected category</option>}
        {categoryChoices.map(({ id, name, archived }) =>
          <option key={id} value={id}>{name}{archived ? ' (archived)' : ''}</option>)}
      </select></label>
      <label>From <input type="date" value={from} max={to || undefined}
        onChange={(event) => change('from', event.currentTarget.value)} /></label>
      <label>To <input type="date" value={to} min={from || undefined}
        onChange={(event) => change('to', event.currentTarget.value)} /></label>
      <label>Sort by <select value={params.get('sort') ?? 'newest'} onChange={(event) => change('sort', event.currentTarget.value)}>
        {sorts.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
    </div>
  </section>;
}

function LedgerTable({ rows, hidden, onAction }: { rows: Transaction[]; hidden: boolean; onAction: TableAction }) {
  return <div className="ledger-table-scroll table-scroll" tabIndex={0} role="region" aria-label="Transaction records">
    <table aria-label="Ledger transactions">
      <thead><tr><th scope="col">Source or description</th><th scope="col">Type</th><th scope="col">Category</th>
        <th scope="col">Date</th><th scope="col">Amount</th><th scope="col">Actions</th></tr></thead>
      <tbody>{rows.map((row) => {
        const Icon = categoryIcon(row.category);
        return <tr key={row.id} data-direction={row.type}>
          <th scope="row"><span className="ledger-row-title"><span className="ledger-symbol"><Icon size={17} aria-hidden="true" /></span>
            <button className="ledger-link" type="button" aria-haspopup="dialog"
              onClick={(event) => onAction('details', row, event.currentTarget)}>{row.description}</button></span></th>
          <td><span className="ledger-badge">{directionLabel(row.type)}</span></td>
          <td>{row.category.name}{row.category.archived && <small>Archived</small>}</td>
          <td><time dateTime={row.occurredOn}>{row.occurredOn}</time></td>
          <td className="ledger-amount">{moneyLabel(row.amount, hidden)}</td>
          <td><div className="ledger-row-actions">
            <button type="button" aria-label={`Edit ${row.description}`} onClick={(event) => onAction('edit', row, event.currentTarget)}>
              <Pencil size={16} aria-hidden="true" />
            </button>
            <button type="button" aria-label={`Delete ${row.description}`} onClick={(event) => onAction('delete', row, event.currentTarget)}>
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </div></td>
        </tr>;
      })}</tbody>
    </table>
  </div>;
}

export function LedgerPage({ type, title }: { type?: CategoryType; title: string }) {
  const [params, setParams] = useSearchParams();
  const [version, setVersion] = useState(0);
  const [action, setAction] = useState<Action>();
  const [closing, setClosing] = useState(false);
  const [notice, setNotice] = useState('');
  const focusTarget = useRef<HTMLElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const query = new URLSearchParams();
  for (const name of ['q', 'categoryId', 'from', 'to', 'sort', 'page', 'type']) {
    const value = params.get(name)?.trim();
    if (value) query.set(name, name === 'q' ? value.slice(0, 100) : value);
  }
  if (type) query.set('type', type);
  const { result, loading, error } = useLedger(query.toString(), version);
  const available = useCategories('', version);
  const historical = result?.meta.categories.filter(({ archived }) => archived) ?? [];
  const [archivedCategories, setArchivedCategories] = useState<LedgerResult['meta']['categories']>([]);
  useEffect(() => {
    const archived = result?.meta.categories.filter(({ archived }) => archived);
    if (!archived?.length) return;
    setArchivedCategories((current) => [...new Map([...current, ...archived].map((category) => [category.id, category])).values()]);
  }, [result]);
  const filters = [...available.rows, ...new Map([...archivedCategories, ...historical].map((row) => [row.id, row])).values()];
  const meta = result?.meta;
  const hidden = meta?.privacyMode ?? true;

  function change(name: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    if (name !== 'page') next.delete('page');
    if (name === 'type') next.delete('categoryId');
    setParams(next, { replace: true, preventScrollReset: true });
  }

  function open(next: Action, button: HTMLButtonElement) {
    focusTarget.current = button;
    setNotice('');
    setAction(next);
  }

  function close(message?: string) {
    if (closeTimer.current !== undefined) return;
    function finish() {
      closeTimer.current = undefined;
      setClosing(false);
      setAction(undefined);
      if (message) {
        setNotice(message);
        if (action?.kind === 'delete' && result?.data.length === 1 && meta && meta.page > 1) {
          change('page', String(meta.page - 1));
        }
        setVersion((current) => current + 1);
      }
      requestAnimationFrame(() => {
        const target = focusTarget.current;
        (!message && target?.isConnected ? target : heading.current)?.focus();
      });
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) finish();
    else {
      setClosing(true);
      closeTimer.current = window.setTimeout(finish, 140);
    }
  }

  const label = type ? directionLabel(type).toLowerCase() : 'transaction';
  const subtitle = type === 'INCOME' ? 'Track what you earn and see where it comes from.'
    : type === 'EXPENSE' ? 'Understand where your money goes and manage every expense.'
    : 'Review income and expenses from a single transaction ledger.';
  const rows = result?.data ?? [];
  const isRecent = !params.get('sort') || params.get('sort') === 'newest';

  return <div className="ledger-page">
    <header className="page-heading ledger-heading">
      <div><h1 ref={heading} tabIndex={-1}>{title}</h1><p>{subtitle}</p></div>
      <button className="primary ledger-add" type="button" disabled={available.loading || Boolean(available.error)}
        onClick={(event) => open({ kind: 'add' }, event.currentTarget)}><Plus size={18} aria-hidden="true" />Add {label}</button>
    </header>
    <LedgerFilters params={params} type={type} categories={filters} change={change}
      clear={() => setParams({}, { replace: true, preventScrollReset: true })} />
    {notice && <p className="ledger-toast success" role="status">{notice}</p>}
    {(error || available.error) && <div className="ledger-toast error" role="alert">
      {error || available.error} <button type="button" onClick={() => setVersion((current) => current + 1)}>Retry</button>
    </div>}
    {loading ? <section role="status" className="ledger-loading"><span className="ledger-sr-only">Loading transactions…</span>
      <div className="ledger-summary" aria-hidden="true">{Array.from({ length: 4 }, (_, index) =>
        <span className="ledger-skeleton" key={index} />)}</div></section> : meta && <>
      <LedgerSummary meta={meta} type={type} />
      <Suspense fallback={<div className="ledger-skeleton" role="status" aria-label="Loading charts" />}>
        <LedgerCharts meta={meta} type={type} />
      </Suspense>
      <section className="ledger-panel ledger-records" aria-label={title + ' records'}>
        <header><h2>{type && isRecent ? `Recent ${label === 'expense' ? 'expenses' : 'income'}` : 'Transactions'}</h2>
          <p role="status">{meta.total.toLocaleString('en-IN')} matching transactions</p></header>
        {rows.length ? <LedgerTable rows={rows} hidden={hidden} onAction={(kind, row, button) => open({ kind, row }, button)} />
          : <div className="ledger-empty"><ArrowLeftRight size={27} aria-hidden="true" />
            <h3>{meta.total ? 'No transactions on this page' : 'No matching transactions'}</h3>
            <p>{meta.total ? 'Return to the first page to view matches.' : 'Adjust your filters or add a transaction to get started.'}</p>
            {meta.total > 0 && <button type="button" onClick={() => change('page', '')}>First page</button>}
          </div>}
        {meta.total > meta.pageSize && <div className="ledger-paging" aria-label="Transaction pages">
          <button type="button" disabled={meta.page <= 1} onClick={() => change('page', String(meta.page - 1))}>Previous</button>
          <span>Page {meta.page} of {Math.ceil(meta.total / meta.pageSize)}</span>
          <button type="button" disabled={meta.page * meta.pageSize >= meta.total} onClick={() => change('page', String(meta.page + 1))}>Next</button>
        </div>}
      </section>
    </>}
    {action?.kind === 'details' && <TransactionDetails id={action.row.id} hidden={hidden} closing={closing}
      onCancel={() => close()} onEdit={(row) => setAction({ kind: 'edit', row })} />}
    {(action?.kind === 'add' || action?.kind === 'edit') && <TransactionEditor
      row={action.kind === 'edit' ? action.row : undefined} fixedType={type} categories={available.rows} hidden={hidden} closing={closing}
      onCancel={() => close()} onSave={() => close(action.kind === 'add' ? 'Transaction added.' : 'Transaction updated.')} />}
    {action?.kind === 'delete' && <TransactionDelete row={action.row} closing={closing}
      onCancel={() => close()} onDelete={() => close('Transaction deleted.')} />}
  </div>;
}
