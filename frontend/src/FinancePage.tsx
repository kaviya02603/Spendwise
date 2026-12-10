import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api, ApiError } from './api';
import type { Data } from './api';
import { MonthlyBudgets, SavingsTrend } from './FinanceCharts';
import type { Category } from './useCategories';

type Kind = 'budgets' | 'savings' | 'goals';
type Row = Record<string, string | boolean | null> & { id: string };
type Field = { name: string; label: string; type?: 'date' | 'month' | 'money'; max?: number;
  optional?: boolean; options?: { value: string; label: string }[] };
type BudgetRow = { category: Category };
type List = { data: Row[]; meta?: { trend?: { day: string; reserved: string }[];
  months?: { month: string; spent: string; limit: string; percent: string }[] } };

const categoriesField = { name: 'categoryId', label: 'Category' };
const amountField = { name: 'amount', label: 'Amount (INR)', type: 'money' } as const;
const dateField = { name: 'occurredOn', label: 'Date', type: 'date' } as const;
const paths: Record<Kind, string> = {
  budgets: '/budgets', savings: '/savings', goals: '/goals',
};
const columns: Record<Kind, [string, string][]> = {
  budgets: [['categoryName', 'Category'], ['month', 'Month'], ['limitAmount', 'Limit'], ['spent', 'Spent'], ['remaining', 'Remaining'], ['usagePercent', 'Usage']],
  savings: [['direction', 'Movement'], ['goalName', 'Goal'], ['occurredOn', 'Date'], ['amount', 'Amount'], ['note', 'Note']],
  goals: [['title', 'Goal'], ['targetAmount', 'Target'], ['saved', 'Saved'], ['deadline', 'Deadline'], ['progressPercent', 'Progress']],
};
const currencyFields = new Set(['amount', 'limitAmount', 'spent', 'remaining', 'targetAmount', 'saved']);
const directions = [{ value: 'ALLOCATE', label: 'Allocate' }, { value: 'WITHDRAW', label: 'Withdraw' }];

function options(items: { id: string; name: string }[]) {
  return items.map(({ id, name }) => ({ value: id, label: name }));
}

function formatMoney(value: string) {
  const sign = value.startsWith('-') ? '−' : '';
  const [whole, fraction] = value.replace(/^-/, '').split('.');
  return `${sign}₹${new Intl.NumberFormat('en-IN').format(BigInt(whole))}.${(fraction ?? '').padEnd(2, '0')}`;
}

function failureMessage(failure: unknown) {
  return failure instanceof Error ? failure.message : 'Request failed';
}

export function FinancePage({ kind, title }: { kind: Kind; title: string }) {
  const [params] = useSearchParams();
  const [data, setData] = useState<List>({ data: [] });
  const [categories, setCategories] = useState<Category[]>([]);
  const [goals, setGoals] = useState<Row[]>([]);
  const [editing, setEditing] = useState<Row | null>();
  const [remove, setRemove] = useState<Row | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [version, refresh] = useState(0);
  const [direction, setDirection] = useState('ALLOCATE');
  const key = useRef<{ body: string; value: string } | null>(null);
  const submission = useRef(false);
  const path = paths[kind];
  const goalParam = kind === 'savings' ? params.get('goal') : null;

  useEffect(() => {
    if (goalParam) setEditing(null);
  }, [goalParam]);

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
    setLoading(true);
    setError('');
    const request = { signal: controller.signal };
    Promise.all([
      api<List>(query.size ? `${path}?${query}` : path, request),
      kind === 'budgets' ? api<Data<Category[]>>('/categories', request) : undefined,
      kind === 'savings' ? api<Data<Row[]>>('/goals', request) : undefined,
    ]).then(([result, categoryList, goalList]) => {
      if (controller.signal.aborted) return;
      setData(result);
      setCategories(categoryList?.data ?? []);
      setGoals(goalList?.data ?? []);
    }).catch((failure: unknown) => {
      if (!controller.signal.aborted) setError(failureMessage(failure));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [filters, kind, path, version]);

  const availableCategories = options(categories.filter((category) => category.type === 'EXPENSE'));
  const fields: Field[] = kind === 'budgets' ? [
    { ...categoriesField, options: availableCategories }, { name: 'month', label: 'Month', type: 'month' },
    { ...amountField, name: 'limitAmount', label: 'Limit (INR)' },
  ] : kind === 'savings' ? [
    { name: 'direction', label: 'Movement', options: directions }, amountField, dateField,
    { name: 'goalId', label: 'Goal', optional: true, options: goals.filter((goal) => !goal.archived || direction === 'WITHDRAW')
      .map((goal) => ({ value: goal.id, label: String(goal.title) })) },
    { name: 'note', label: 'Note', max: 200, optional: true },
  ] : [
    { name: 'title', label: 'Title', max: 100 },
    { ...amountField, name: 'targetAmount', label: 'Target (INR)' },
    { name: 'deadline', label: 'Deadline', type: 'date', optional: true },
  ];

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submission.current) return;
    const values = Object.fromEntries([...new FormData(event.currentTarget)]
      .map(([name, value]) => [name, value === '' ? null : value]));
    if (editing && kind === 'budgets' && values.categoryId === editing.categoryId) {
      delete values.categoryId;
    }
    if (kind === 'savings' && !values.note) delete values.note;
    const body = JSON.stringify(values);
    if (!editing && kind === 'savings' && key.current?.body !== body) {
      key.current = { body, value: crypto.randomUUID() };
    }
    submission.current = true;
    setPending(true);
    setError('');
    setFieldErrors({});
    setSuccess('');
    try {
      await api(editing ? `${path}/${editing.id}` : path, {
        method: editing ? 'PATCH' : 'POST', body,
        headers: key.current ? { 'Idempotency-Key': key.current.value } : undefined,
      });
      key.current = null;
      setEditing(undefined);
      setSuccess('Saved.');
      refresh((value) => value + 1);
    } catch (failure) {
      setError(failureMessage(failure));
      if (failure instanceof ApiError) setFieldErrors(failure.fields ?? {});
    } finally {
      submission.current = false;
      setPending(false);
    }
  }

  async function confirmRemove() {
    if (!remove || submission.current) return;
    submission.current = true;
    setPending(true);
    setError('');
    setSuccess('');
    try {
      await api(`${path}/${remove.id}`, { method: 'DELETE' });
      setRemove(null);
      setSuccess(kind === 'goals' ? 'Archived.' : 'Removed.');
      refresh((value) => value + 1);
    } catch (failure) {
      setError(failureMessage(failure));
    } finally {
      submission.current = false;
      setPending(false);
    }
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFilters(Object.fromEntries([...new FormData(event.currentTarget)].map(([field, value]) => [field, String(value)])));
  }

  function renderValue(row: Row, name: string) {
    if (name === 'categoryName') return (row as unknown as BudgetRow).category?.name ?? '—';
    if (name === 'goalName') return String(goals.find((goal) => goal.id === row.goalId)?.title ?? '—');
    const value = row[name];
    if (typeof value !== 'string' || !value) return '—';
    if (currencyFields.has(name)) return formatMoney(value);
    if (name.endsWith('Percent')) {
      return <div className="progress"><progress value={Math.min(Number(value), 100)} max={100}
        aria-label={name === 'usagePercent' ? 'Budget usage' : 'Goal progress'} /> <span>{value}%</span></div>;
    }
    return directions.find((choice) => choice.value === value)?.label ?? value;
  }

  const meta = data.meta;
  const archive = kind === 'goals';
  const subtitles: Record<Kind, string> = {
    budgets: 'Set and track your monthly budget',
    savings: 'Track savings over time',
    goals: 'Set targets and track your progress',
  };

  function rowActions(row: Row) {
    if (row.archived) return 'Archived';
    return <div className="actions">
      {kind !== 'savings' && <button onClick={() => { setEditing(row); setFieldErrors({}); key.current = null; }}>Edit</button>}
      {kind === 'goals' && <Link to={`/savings?goal=${row.id}`}>Allocate</Link>}
      <button onClick={() => setRemove(row)}>{archive ? 'Archive' : 'Remove'}</button>
    </div>;
  }

  return <>
    <header className="page-heading"><div><h1>{title}</h1><p>{subtitles[kind]}</p></div>
      <button className="primary" onClick={() => {
        setEditing(null); setFieldErrors({}); setDirection('ALLOCATE'); key.current = null;
      }}>Add {kind === 'savings' ? 'movement' : kind === 'budgets' ? 'budget' : 'goal'}</button>
    </header>
    {success && <p className="success" role="status">{success}</p>}
    {error && <p className="error" role="alert">{error}{!pending && editing === undefined && !remove &&
      <> <button onClick={() => refresh((value) => value + 1)}>Retry</button></>}</p>}
    {kind === 'budgets' && <form className="panel filters" onSubmit={applyFilters}>
      <label>Month <input name="month" type="month" /></label>
      <button>Apply filters</button>
    </form>}
    {editing !== undefined && !loading && <section className="panel" aria-label={editing ? 'Edit record' : 'Add record'}>
      <h2>{editing ? 'Edit record' : 'Add record'}</h2>
      <form className="record-form" key={editing?.id ?? 'new'} onSubmit={save}>
        {fields.map((field) => {
          const current = String(editing?.[field.name] ?? (field.name === 'goalId' ? goalParam ?? '' : ''));
          return <label key={field.name}>{field.label}
            {field.options ? <select name={field.name} required={!field.optional}
              defaultValue={current || (field.name === 'direction' ? 'ALLOCATE' : '')}
              onChange={field.name === 'direction' ? (event) => setDirection(event.currentTarget.value) : undefined}>
              <option value="">{field.optional ? 'None' : 'Select'}</option>
              {current && !field.options.some((item) => item.value === current) &&
                <option value={current}>Current selection</option>}
              {field.options.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select> : <input name={field.name} defaultValue={current}
              aria-invalid={Boolean(fieldErrors[field.name])}
              type={field.type === 'money' || !field.type ? 'text' : field.type}
              inputMode={field.type === 'money' ? 'decimal' : undefined}
              pattern={field.type === 'money' ? '[0-9]{1,12}([.][0-9]{1,2})?' : undefined}
              required={!field.optional} maxLength={field.max} />}
            {fieldErrors[field.name] && <span className="error">{fieldErrors[field.name]}</span>}
          </label>;
        })}
        <div className="actions"><button className="primary" disabled={pending}>Save</button>
          <button type="button" disabled={pending} onClick={() => { setEditing(undefined); key.current = null; }}>Cancel</button></div>
      </form>
    </section>}
    {remove && <section className="panel" role="alert" aria-label="Confirm change">
      <p>{archive ? 'Archive' : 'Remove'} {String(remove.title ?? remove.name ?? remove.description ?? 'this record')}?</p>
      <div className="actions"><button className="primary" disabled={pending} onClick={confirmRemove}>Confirm</button>
        <button disabled={pending} onClick={() => setRemove(null)}>Cancel</button></div>
    </section>}
    {loading ? <section className="panel" role="status">Loading…</section> :
      <>
        {kind === 'savings' && !!meta?.trend?.length && <div className="feature-panels">
          <section className="panel balance-card"><h2>Reserved savings</h2><p className="total">{formatMoney(meta.trend.at(-1)!.reserved)}</p></section>
          <section className="panel"><h2>Savings trend</h2><SavingsTrend points={meta.trend} money={formatMoney} /></section>
        </div>}
        {kind === 'budgets' && !!meta?.months?.length && <section className="panel">
          <h2>Monthly budget</h2><MonthlyBudgets values={meta.months} money={formatMoney} />
        </section>}
        {kind === 'goals' && !!data.data.length ? <section className="tile-grid" aria-label={title}>
          {data.data.map((row) => <article className="panel tile" key={row.id}>
            <div className="tile-symbol" aria-hidden="true">?</div>
            <h2>{String(row.title)}</h2>
              <p>{renderValue(row, 'saved')} of {renderValue(row, 'targetAmount')}</p>
              {renderValue(row, 'progressPercent')}
              {row.deadline && <p>Due {String(row.deadline)}</p>}
            {rowActions(row)}
          </article>)}
        </section> : <section className="panel">
          {!data.data.length ? <p>{error ? 'Records are unavailable.' : 'No records found.'}</p> : <div className="table-scroll" tabIndex={0} role="region" aria-label={`${title} records`}>
            <table aria-label={title}><thead><tr>{columns[kind].map(([name, label]) => <th key={name} scope="col">{label}</th>)}<th scope="col">Actions</th></tr></thead>
              <tbody>{data.data.map((row) => <tr key={row.id}>
                {columns[kind].map(([name]) => <td key={name}>{renderValue(row, name)}{name === 'usagePercent' && row.atLimit &&
                  <span className="error"> Limit reached</span>}</td>)}
                <td>{rowActions(row)}</td>
              </tr>)}</tbody>
            </table></div>}
        </section>}
      </>}
  </>;
}
