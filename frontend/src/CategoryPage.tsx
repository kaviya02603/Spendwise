import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { useSearchParams } from 'react-router';
import { api } from './api';
import { CategoryArchiveDialog } from './CategoryArchiveDialog';
import { CategoryDialog } from './CategoryDialog';
import { CategoryEditor } from './CategoryEditor';
import { Archive, ArrowDownLeft, ArrowUpRight, categoryIcon, iconChoices, LayoutGrid, List, Pencil, Plus, Search, X } from './categoryIcons';
import { useCategories } from './useCategories';
import type { Category, CategoryType } from './useCategories';
import './CategoryPage.css';

const types = [
  { value: 'INCOME', label: 'Income', icon: ArrowDownLeft, tone: 'income' },
  { value: 'EXPENSE', label: 'Expense', icon: ArrowUpRight, tone: 'expense' },
] as const;

const views = [
  { value: 'grid', label: 'Grid', icon: LayoutGrid },
  { value: 'list', label: 'List', icon: List },
] as const;
type CategoryView = typeof views[number]['value'];
const nameOrder = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

function CategoryCount({ count }: { count: number }) {
  const [display, setDisplay] = useState(0);
  const previous = useRef(0);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const start = previous.current;
    const startedAt = performance.now();
    let frame = requestAnimationFrame(function update(now) {
      const progress = reducedMotion.matches ? 1 : Math.min(1, (now - startedAt) / 280);
      const value = Math.round(start + (count - start) * (1 - (1 - progress) ** 3));
      previous.current = value;
      setDisplay(value);
      if (progress < 1) frame = requestAnimationFrame(update);
    });
    return () => cancelAnimationFrame(frame);
  }, [count]);

  return <><span className="category-sr-only">{count}</span><strong aria-hidden="true">{display}</strong></>;
}

function CategorySummary({ rows, loading }: { rows: Category[]; loading: boolean }) {
  const income = rows.filter((row) => row.type === 'INCOME').length;
  const metrics = [
    { label: 'Total active categories', count: rows.length, icon: LayoutGrid, tone: 'total' },
    { label: 'Income categories', count: income, icon: ArrowDownLeft, tone: 'income' },
    { label: 'Expense categories', count: rows.length - income, icon: ArrowUpRight, tone: 'expense' },
  ];
  return <section className="category-summary" aria-label="Active category totals" aria-busy={loading}>
    {metrics.map(({ label, count, icon: Icon, tone }) => <article key={tone} className="category-summary-card" data-tone={tone}>
      <span className="category-symbol"><Icon size={20} aria-hidden="true" /></span>
      <div><h2>{label}</h2>{loading ? <span className="category-skeleton category-number-skeleton" aria-hidden="true" />
        : <CategoryCount count={count} />}</div>
    </article>)}
  </section>;
}

function CategoryFilters({ query, type, onChange }: {
  query: string;
  type: CategoryType | '';
  onChange: (query: string, type: CategoryType | '') => void;
}) {
  const search = useRef<HTMLInputElement>(null);
  return <div className="category-toolbar">
    <div className="category-search">
      <Search size={19} aria-hidden="true" />
      <input ref={search} aria-label="Filter by category name" type="search" placeholder="Search categories"
        maxLength={80} value={query} onChange={(event) => onChange(event.currentTarget.value, type)} />
      {query && <button type="button" aria-label="Clear category search" onClick={() => {
        onChange('', type);
        search.current?.focus();
      }}><X size={17} aria-hidden="true" /></button>}
    </div>
    <div className="category-filters" role="group" aria-label="Filter by category type">
      {[{ label: 'All', value: '' as const }, ...types].map(({ label, value }) =>
        <button type="button" key={value} aria-pressed={type === value} onClick={() => onChange(query, value)}>{label}</button>)}
    </div>
  </div>;
}

function CategoryCard({ row, index, removing, onDetails, onEdit, onArchive }: {
  row: Category;
  index: number;
  removing: boolean;
  onDetails: (trigger: HTMLButtonElement) => void;
  onEdit: (trigger: HTMLButtonElement) => void;
  onArchive: (trigger: HTMLButtonElement) => void;
}) {
  const { label, tone } = row.type === 'INCOME' ? types[0] : types[1];
  const Icon = categoryIcon(row);
  return <article className="category-entry" data-tone={tone} data-removing={removing}
    style={{ '--entry-delay': `${Math.min(index, 7) * 24}ms` } as CSSProperties}>
    <span className="category-symbol"><Icon size={21} aria-hidden="true" /></span>
    <div className="min-w-[0]">
      <h3><button type="button" className="category-name" aria-label={`View details for ${row.name}`}
        aria-haspopup="dialog" onClick={(event) => onDetails(event.currentTarget)}>{row.name}</button></h3>
      <span className="category-badge">{label}</span>
    </div>
    <div className="category-entry-actions">
      <button type="button" aria-label={`Edit ${row.name}`} title="Edit category" onClick={(event) => onEdit(event.currentTarget)}>
        <Pencil size={16} aria-hidden="true" />
      </button>
      <button type="button" aria-label={`Archive ${row.name}`} title="Archive category" onClick={(event) => onArchive(event.currentTarget)}>
        <Archive size={17} aria-hidden="true" />
      </button>
    </div>
  </article>;
}

function CategoryDetails({ row, closing, onClose, onEdit }: {
  row: Category;
  closing: boolean;
  onClose: () => void;
  onEdit: () => void;
}) {
  const type = row.type === 'INCOME' ? types[0] : types[1];
  const Icon = categoryIcon(row);
  const iconLabel = iconChoices.find(({ value }) => value === (row.icon ?? ''))?.label;
  return <CategoryDialog title="Category details" drawer pending={false} closing={closing} onCancel={onClose}>
    <button type="button" className="category-drawer-close" aria-label="Close category details" autoFocus onClick={onClose}>
      <X size={20} aria-hidden="true" />
    </button>
    <div className="category-drawer-identity" data-tone={type.tone}>
      <span className="category-symbol"><Icon size={24} aria-hidden="true" /></span>
      <h3>{row.name}</h3>
    </div>
    <dl className="category-detail-fields">
      <div><dt>Type</dt><dd>{type.label}</dd></div>
      <div><dt>Icon choice</dt><dd>{iconLabel}</dd></div>
    </dl>
    <button type="button" className="category-primary" onClick={onEdit}>
      <Pencil size={16} aria-hidden="true" /> Edit category
    </button>
  </CategoryDialog>;
}

type Action = { kind: 'add' } | { kind: 'edit' | 'archive' | 'details'; row: Category };

export function CategoryPage() {
  const [params, setParams] = useSearchParams();
  const [revision, setRevision] = useState(0);
  const [view, setView] = useState<CategoryView>('grid');
  const [sort, setSort] = useState('asc');
  const [action, setAction] = useState<Action>();
  const [archiveError, setArchiveError] = useState('');
  const [archiving, setArchiving] = useState(false);
  const [closing, setClosing] = useState(false);
  const [removingId, setRemovingId] = useState('');
  const [notice, setNotice] = useState('');
  const archivePending = useRef(false);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const query = (params.get('q') ?? '').slice(0, 80);
  const type = types.find(({ value }) => value === params.get('type'))?.value ?? '';
  const filters = new URLSearchParams();
  if (query.trim()) filters.set('q', query.trim());
  if (type) filters.set('type', type);

  const catalogue = useCategories('', revision);
  const matches = useCategories(filters.size ? filters.toString() : null, revision);
  const result = filters.size ? matches : catalogue;

  function changeFilters(nextQuery: string, nextType: CategoryType | '') {
    const next = new URLSearchParams();
    if (nextQuery) next.set('q', nextQuery);
    if (nextType) next.set('type', nextType);
    setParams(next, { replace: true, preventScrollReset: true });
  }

  function open(next: Action, button: HTMLButtonElement) {
    trigger.current = button;
    setArchiveError('');
    setNotice('');
    setAction(next);
  }

  function close(savedMessage?: string) {
    if (closeTimer.current !== undefined) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finishClose(savedMessage);
      return;
    }
    setClosing(true);
    closeTimer.current = window.setTimeout(() => finishClose(savedMessage), 140);
  }

  function finishClose(savedMessage?: string) {
    closeTimer.current = undefined;
    setClosing(false);
    setRemovingId('');
    setAction(undefined);
    if (savedMessage) {
      setNotice(savedMessage);
      setRevision((value) => value + 1);
    }
    requestAnimationFrame(() => {
      const target = !savedMessage && trigger.current?.isConnected ? trigger.current : addButton.current;
      target?.focus();
    });
  }

  async function archive() {
    if (action?.kind !== 'archive' || archivePending.current) return;
    archivePending.current = true;
    setArchiving(true);
    setArchiveError('');
    try {
      await api('/categories/' + action.row.id, { method: 'DELETE' });
      setRemovingId(action.row.id);
      close('Category archived.');
    } catch (failure) {
      setArchiveError(failure instanceof Error ? failure.message : 'Could not archive the category.');
    } finally {
      archivePending.current = false;
      setArchiving(false);
    }
  }

  return <div className="category-page">
    <header className="page-heading category-heading">
      <div><h1>Category Management</h1><p>Organize income and expenses with a catalogue that fits your finances.</p></div>
      <button ref={addButton} type="button" className="category-primary"
        onClick={(event) => open({ kind: 'add' }, event.currentTarget)}><Plus size={19} aria-hidden="true" />Add category</button>
    </header>
    {!catalogue.error && <CategorySummary rows={catalogue.rows} loading={catalogue.loading} />}
    <CategoryFilters query={query} type={type} onChange={changeFilters} />
    <div className="category-notices" aria-live="polite">
      {notice && <p className="category-notice" role="status">{notice}</p>}
    </div>
    {(catalogue.error || result.error) && <div className="category-notice category-error" role="alert">
      {result.error || catalogue.error} <button type="button" onClick={() => setRevision((value) => value + 1)}>Retry</button>
    </div>}
    <div className="category-results" aria-busy={result.loading}>
      <div className="category-results-bar">
        <p className="category-result-count" role="status">{result.loading ? 'Loading categories…'
          : result.error ? 'Categories unavailable.' : `${result.rows.length} ${result.rows.length === 1 ? 'category' : 'categories'} found`}</p>
        <div className="category-view-controls">
          <label className="category-sort">Sort by
            <select value={sort} onChange={(event) => setSort(event.currentTarget.value)}>
              <option value="asc">Name (A–Z)</option>
              <option value="desc">Name (Z–A)</option>
            </select>
          </label>
          <div className="category-filters category-view-switch" role="group" aria-label="Category layout">
            {views.map(({ value, label, icon: Icon }) => <button key={value} type="button"
              aria-label={`${label} view`} aria-pressed={view === value} onClick={() => setView(value)}>
              <Icon size={16} aria-hidden="true" />{label}
            </button>)}
          </div>
        </div>
      </div>
      {result.loading ? <div className="category-grid" data-view={view} aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => <span className="category-skeleton category-entry-skeleton" key={index} />)}
      </div> : !result.error && (result.rows.length ? types.map(({ value, label }) => {
        const rows = result.rows.filter((row) => row.type === value)
          .sort((first, second) => sort === 'asc' ? nameOrder.compare(first.name, second.name)
            : nameOrder.compare(second.name, first.name));
        return rows.length > 0 && <section key={value} className="category-section" aria-labelledby={`category-${value}`}>
          <h2 id={`category-${value}`}>{label} categories <span>{rows.length}</span></h2>
          <div className="category-grid" data-view={view}>
            {rows.map((row, index) => <CategoryCard key={row.id} row={row} index={index} removing={removingId === row.id}
              onDetails={(button) => open({ kind: 'details', row }, button)}
              onEdit={(button) => open({ kind: 'edit', row }, button)}
              onArchive={(button) => open({ kind: 'archive', row }, button)} />)}
          </div>
        </section>;
      }) : <section className="category-empty">
        <LayoutGrid size={28} aria-hidden="true" />
        <h2>{filters.size ? 'No categories match' : 'No active categories yet'}</h2>
        <p>{filters.size ? 'Try a different name or category type.' : 'Add an income or expense category to get started.'}</p>
        {filters.size ? <button type="button" onClick={() => changeFilters('', '')}>Clear filters</button>
          : <button type="button" onClick={(event) => open({ kind: 'add' }, event.currentTarget)}>Add your first category</button>}
      </section>)}
    </div>
    {action?.kind === 'details' && <CategoryDetails row={action.row} closing={closing}
      onClose={() => close()} onEdit={() => setAction({ kind: 'edit', row: action.row })} />}
    {action?.kind === 'archive' && <CategoryArchiveDialog name={action.row.name} pending={archiving} closing={closing}
      error={archiveError} onCancel={() => close()} onConfirm={archive} />}
    {(action?.kind === 'add' || action?.kind === 'edit') && <CategoryEditor
      category={action.kind === 'edit' ? action.row : undefined} closing={closing} onCancel={() => close()}
      onSave={() => close(action.kind === 'add' ? 'Category created.' : 'Category updated.')} />}
  </div>;
}
