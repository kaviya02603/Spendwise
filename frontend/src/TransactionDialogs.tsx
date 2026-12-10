import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeftRight, CalendarDays, Trash2 } from 'lucide-react';
import { api, ApiError } from './api';
import type { Data } from './api';
import { CategoryDialog } from './CategoryDialog';
import { categoryIcon } from './categoryIcons';
import type { Category, CategoryType } from './useCategories';
import { directionLabel, ledgerError, moneyLabel } from './useLedger';
import type { Transaction } from './useLedger';

type DialogActions = { closing: boolean; onCancel: () => void };
type EditorProps = DialogActions & {
  row?: Transaction;
  fixedType?: CategoryType;
  categories: Category[];
  hidden: boolean;
  onSave: () => void;
};

function today() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

export function TransactionEditor({ row, fixedType, categories, hidden, closing, onCancel, onSave }: EditorProps) {
  const [type, setType] = useState<CategoryType>(row?.type ?? fixedType ?? 'EXPENSE');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const saving = useRef(false);
  const requests = useRef(new Map<string, string>());
  const choices = categories.filter((category) => category.type === type);
  const historical = row && !choices.some(({ id }) => id === row.categoryId) ? row.category : undefined;
  const optionalAmount = Boolean(row && hidden);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current || closing) return;
    const values = new FormData(event.currentTarget);
    const description = String(values.get('description') ?? '').trim();
    const amount = String(values.get('amount') ?? '');
    const occurredOn = String(values.get('occurredOn') ?? '');
    const categoryId = String(values.get('categoryId') ?? '');
    const amountValid = optionalAmount && !amount || /[1-9]/.test(amount);
    if (!description || !amountValid) {
      setFields({ ...(!description && { description: 'Enter a description.' }),
        ...(!amountValid && { amount: 'Enter an amount greater than zero.' }) });
      return;
    }
    const common = { description, occurredOn, ...(amount && { amount }) };
    const body = JSON.stringify(row ? { ...common, ...(row.categoryId !== categoryId && { categoryId }) }
      : { ...common, categoryId, type });
    if (!row && !requests.current.has(body)) requests.current.set(body, crypto.randomUUID());
    const requestId = requests.current.get(body);
    saving.current = true;
    setPending(true);
    setError('');
    setFields({});
    try {
      await api(row ? '/transactions/' + row.id : '/transactions', {
        method: row ? 'PATCH' : 'POST', body,
        headers: requestId ? { 'Idempotency-Key': requestId } : undefined,
      });
      onSave();
    } catch (failure) {
      setError(ledgerError(failure));
      if (failure instanceof ApiError) setFields(failure.fields ?? {});
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  const fieldError = (name: string) => fields[name] && <span id={`transaction-${name}-error`} className="error">{fields[name]}</span>;
  const accessibility = (name: string) => ({
    'aria-invalid': Boolean(fields[name]),
    'aria-describedby': fields[name] ? `transaction-${name}-error` : undefined,
  });

  return <CategoryDialog title={row ? 'Edit transaction' : fixedType ? `Add ${directionLabel(fixedType).toLowerCase()}` : 'Add transaction'}
    pending={pending} closing={closing} onCancel={onCancel}>
    <form className="ledger-form" aria-label={row ? 'Edit record' : 'Add record'} onSubmit={save} aria-busy={pending}>
      <fieldset disabled={pending}>
        {!row && !fixedType && <label>Type <select value={type} onChange={(event) => {
          const next = event.currentTarget.value;
          if (next === 'INCOME' || next === 'EXPENSE') setType(next);
        }}>
          <option value="EXPENSE">Expense</option><option value="INCOME">Income</option>
        </select></label>}
        <label>{type === 'INCOME' ? 'Income source' : 'Description'}
          <input name="description" required maxLength={200} autoFocus defaultValue={row?.description}
            {...accessibility('description')} />{fieldError('description')}
        </label>
        <label>Category
          <select key={type} name="categoryId" required defaultValue={row?.categoryId ?? ''} {...accessibility('categoryId')}>
            <option value="">Choose a category</option>
            {historical && <option value={historical.id}>{historical.name} (historical)</option>}
            {choices.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>{fieldError('categoryId')}
        </label>
        {!choices.length && !historical && <p>No active {directionLabel(type).toLowerCase()} categories. Add one in Category Management.</p>}
        <div className="ledger-form-values">
          <label>Amount (INR)
            <input name="amount" inputMode="decimal" required={!optionalAmount} pattern="[0-9]{1,12}([.][0-9]{1,2})?"
              maxLength={15} defaultValue={optionalAmount ? '' : row?.amount}
              placeholder={optionalAmount ? 'Leave blank to keep amount' : undefined} {...accessibility('amount')} />{fieldError('amount')}
          </label>
          <label>Date
            <input name="occurredOn" type="date" required defaultValue={row?.occurredOn ?? today()}
              {...accessibility('occurredOn')} />{fieldError('occurredOn')}
          </label>
        </div>
      </fieldset>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="category-modal-actions">
        <button type="button" disabled={pending} onClick={onCancel}>Cancel</button>
        <button className="primary" disabled={pending || (!choices.length && !historical)}>
          {pending ? 'Saving…' : 'Save transaction'}
        </button>
      </div>
    </form>
  </CategoryDialog>;
}

export function TransactionDelete({ row, closing, onCancel, onDelete }: DialogActions & {
  row: Transaction;
  onDelete: () => void;
}) {
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function remove() {
    if (submitting.current || closing) return;
    submitting.current = true;
    setPending(true);
    setError('');
    try {
      await api('/transactions/' + row.id, { method: 'DELETE' });
      onDelete();
    } catch (failure) {
      setError(ledgerError(failure));
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }
  return <CategoryDialog title="Delete transaction?" pending={pending} closing={closing} onCancel={onCancel}>
    <p><strong>{row.description}</strong> will be removed from the ledger and its totals.</p>
    {error && <p role="alert" className="error">{error}</p>}
    <div className="category-modal-actions">
      <button autoFocus type="button" disabled={pending} onClick={onCancel}>Cancel</button>
      <button type="button" className="category-danger" disabled={pending} onClick={remove}>
        <Trash2 size={16} aria-hidden="true" />{pending ? 'Deleting…' : 'Delete transaction'}
      </button>
    </div>
  </CategoryDialog>;
}

export function TransactionDetails({ id, hidden, closing, onCancel, onEdit }: DialogActions & {
  id: string;
  hidden: boolean;
  onEdit: (row: Transaction) => void;
}) {
  const [row, setRow] = useState<Transaction>();
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    api<Data<Transaction>>('/transactions/' + id, { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setRow(data);
    }).catch((failure: unknown) => {
      if (!controller.signal.aborted) setError(ledgerError(failure));
    });
    return () => controller.abort();
  }, [id]);
  const Icon = row ? categoryIcon(row.category) : ArrowLeftRight;
  return <CategoryDialog title="Transaction details" drawer pending={false} closing={closing} onCancel={onCancel}>
    {error ? <p role="alert" className="error">{error}</p> : !row ? <p role="status">Loading transaction…</p> : <>
      <div className="category-drawer-identity">
        <span className="category-symbol"><Icon size={23} aria-hidden="true" /></span><h3>{row.description}</h3>
      </div>
      <dl className="category-detail-fields">
        <div><dt>Amount</dt><dd>{moneyLabel(row.amount, hidden)}</dd></div>
        <div><dt>Type</dt><dd>{directionLabel(row.type)}</dd></div>
        <div><dt>Category</dt><dd>{row.category.name}{row.category.archived && ' (archived)'}</dd></div>
        <div><dt>Date</dt><dd><CalendarDays size={15} aria-hidden="true" /> <time dateTime={row.occurredOn}>{row.occurredOn}</time></dd></div>
      </dl>
    </>}
    <div className="category-modal-actions">
      <button type="button" autoFocus onClick={onCancel}>Close details</button>
      {row && <button type="button" className="primary" onClick={() => onEdit(row)}>Edit transaction</button>}
    </div>
  </CategoryDialog>;
}
