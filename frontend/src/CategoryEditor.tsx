import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { api, ApiError } from './api';
import { CategoryDialog } from './CategoryDialog';
import { iconChoices, Search, X } from './categoryIcons';
import type { Category } from './useCategories';

export function CategoryEditor({ category, closing, onCancel, onSave }: {
  category?: Category;
  closing: boolean;
  onCancel: () => void;
  onSave: () => void;
}) {
  const [name, setName] = useState(category?.name ?? '');
  const [icon, setIcon] = useState(category?.icon ?? '');
  const [iconQuery, setIconQuery] = useState('');
  const [touched, setTouched] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const submitting = useRef(false);
  const iconSearch = useRef<HTMLInputElement>(null);
  const nameError = fields.name || (touched && !name.trim() ? 'Enter a category name.' : '');
  const iconMatches = iconChoices.filter(({ label, keywords }) =>
    `${label} ${keywords}`.toLowerCase().includes(iconQuery.trim().toLowerCase()));
  const selectedIcon = iconChoices.find(({ value }) => value === icon);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    setTouched(true);
    if (!name.trim()) return;
    const form = new FormData(event.currentTarget);
    const details = { name: name.trim(), icon: icon || null };
    submitting.current = true;
    setPending(true);
    setError('');
    setFields({});
    try {
      await api(category ? '/categories/' + category.id : '/categories', {
        method: category ? 'PATCH' : 'POST',
        body: JSON.stringify(category ? details : { ...details, type: form.get('type') }),
      });
      onSave();
    } catch (failure) {
      setError(failure instanceof ApiError && failure.status === 409
        ? 'A category with that name already exists for this type.'
        : failure instanceof Error ? failure.message : 'Could not save the category.');
      if (failure instanceof ApiError) setFields(failure.fields ?? {});
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return <CategoryDialog title={category ? 'Edit category' : 'Add category'} pending={pending}
    closing={closing} onCancel={onCancel}>
    <form onSubmit={save} aria-busy={pending}>
      <label htmlFor="category-name">Category name</label>
      <input id="category-name" name="name" autoFocus required value={name} maxLength={80}
        disabled={pending} placeholder="e.g. Travel"
        aria-invalid={Boolean(nameError)} aria-describedby={nameError ? 'category-name-error' : undefined}
        onBlur={() => setTouched(true)} onChange={(event) => {
          setName(event.currentTarget.value);
          if (fields.name) setFields((previous) => ({ ...previous, name: '' }));
        }} />
      {nameError && <span id="category-name-error" className="category-error">{nameError}</span>}
      <label htmlFor="category-type">Type</label>
      {category ? <input id="category-type" readOnly value={category.type === 'INCOME' ? 'Income' : 'Expense'} />
        : <select id="category-type" name="type" disabled={pending} defaultValue="EXPENSE"
            aria-invalid={Boolean(fields.type)} aria-describedby={fields.type ? 'category-type-error' : undefined}>
            <option value="EXPENSE">Expense</option><option value="INCOME">Income</option>
          </select>}
      {fields.type && <span id="category-type-error" className="category-error">{fields.type}</span>}
      <fieldset className="category-icon-picker" disabled={pending}>
        <legend>Icon</legend>
        <div className="category-icon-search">
          <Search size={17} aria-hidden="true" />
          <input ref={iconSearch} type="search" aria-label="Search icons" placeholder="Search icons"
            value={iconQuery} onChange={(event) => setIconQuery(event.currentTarget.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault(); }} />
          {iconQuery && <button type="button" aria-label="Clear icon search" onClick={() => {
            iconSearch.current?.focus();
            setIconQuery('');
          }}><X size={16} aria-hidden="true" /></button>}
        </div>
        <p className="category-icon-selection" role="status">
          {selectedIcon && `Selected icon: ${selectedIcon.label}. `}
          {iconMatches.length === 0 && 'No icons match your search.'}
        </p>
        <div className="category-icon-options">
          {iconMatches.map(({ value, label, icon: Icon }) =>
            <label key={value} title={label}>
              <input type="radio" name="icon" value={value} checked={value === icon}
                onChange={(event) => setIcon(event.currentTarget.value)} />
              <span><Icon size={18} aria-hidden="true" />{label}</span>
            </label>)}
        </div>
      </fieldset>
      {fields.icon && <span className="category-error">{fields.icon}</span>}
      {error && <p className="category-error" role="alert">{error}</p>}
      <div className="category-modal-actions">
        <button type="button" disabled={pending} onClick={onCancel}>Cancel</button>
        <button type="submit" className="category-primary" disabled={pending}>
          {pending ? 'Saving…' : 'Save category'}
        </button>
      </div>
    </form>
  </CategoryDialog>;
}
