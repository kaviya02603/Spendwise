import { NavLink, Navigate, Route, Routes, useNavigate } from 'react-router';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Goal, LayoutGrid, PiggyBank, Search, Wallet } from 'lucide-react';
import type { User } from './api';
import { AppLayout } from './AppLayout';
import { FinancePage } from './FinancePage';
import { LedgerPage } from './LedgerPage';
import { CategoryPage } from './CategoryPage';

const pages = [
  { href: '/categories', title: 'Category Management', label: 'Categories', kind: 'categories', icon: LayoutGrid },
  { href: '/income', title: 'Income Management', label: 'Income', kind: 'income', icon: ArrowDownLeft },
  { href: '/expenses', title: 'Expense Management', label: 'Expenses', kind: 'expenses', icon: ArrowUpRight },
  { href: '/transactions', title: 'Transaction History', label: 'Transactions', kind: 'history', icon: ArrowLeftRight },
  { href: '/budgets', title: 'Budget Management', label: 'Budgets', kind: 'budgets', icon: Wallet },
  { href: '/savings', title: 'Savings Management', label: 'Savings', kind: 'savings', icon: PiggyBank },
  { href: '/goals', title: 'Financial Goals', label: 'Goals', kind: 'goals', icon: Goal },
] as const;

export function Workspace({ user, onLogout, error }: {
  user: User; onLogout: () => Promise<void>; error: string;
}) {
  const navigate = useNavigate();
  const sidebar = <>
    <form className="sidebar-search" aria-label="Workspace search" onSubmit={(event) => {
      event.preventDefault();
      const values = new FormData(event.currentTarget);
      const ledger = values.get('scope') === 'transactions';
      const q = String(values.get('q') ?? '').trim().slice(0, ledger ? 100 : 80);
      navigate({ pathname: ledger ? '/transactions' : '/categories', search: new URLSearchParams({ q }).toString() });
    }}>
      <select name="scope" aria-label="Search in"><option value="categories">Categories</option>
        <option value="transactions">Transactions</option></select>
      <input name="q" type="search" aria-label="Search workspace" placeholder="Search workspace" maxLength={100} required />
      <button type="submit" aria-label="Search"><Search size={17} aria-hidden="true" /></button>
    </form>
    <nav aria-label="Finance">
      {pages.map(({ href, label, icon: Icon }) => <NavLink to={href} key={href} aria-label={label} title={label}>
        <Icon size={19} aria-hidden="true" /><span className="sidebar-label">{label}</span>
      </NavLink>)}
    </nav>
  </>;

  return <Routes>
    <Route element={<AppLayout key={user.id} sidebar={sidebar} error={error} user={user} onLogout={onLogout} />}>
      {pages.map(({ href, title, kind }) => <Route key={href} path={href}
        element={kind === 'categories' ? <CategoryPage />
          : kind === 'income' || kind === 'expenses' || kind === 'history'
            ? <LedgerPage key={kind} title={title} type={kind === 'income' ? 'INCOME' : kind === 'expenses' ? 'EXPENSE' : undefined} />
            : <FinancePage key={kind} kind={kind} title={title} />} />)}
      <Route path="*" element={<Navigate to="/categories" replace />} />
    </Route>
  </Routes>;
}
