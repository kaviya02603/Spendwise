import { useEffect, useState } from 'react';
import { api } from './api';
import type { Category, CategoryType } from './useCategories';

export type Transaction = {
  id: string;
  type: CategoryType;
  categoryId: string;
  category: Category;
  amount: string;
  description: string;
  occurredOn: string;
};
export type LedgerResult = {
  data: Transaction[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    breakdown: { name: string; amount: string }[];
    summary?: { total: string; current: string; previous: string };
    period: { income: string; expenses: string; balance: string };
    months: { month: string; income: string; expenses: string }[];
    categories: Pick<Category, 'id' | 'name' | 'type' | 'archived'>[];
    privacyMode: boolean;
  };
};

export function useLedger(query: string, version: number): { result?: LedgerResult; error?: string; loading: boolean } {
  const key = JSON.stringify([query, version]);
  const [state, setState] = useState<{ key: string; result?: LedgerResult; error?: string }>();
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      api<LedgerResult>('/transactions?' + query, { signal: controller.signal }).then((result) => {
        if (!controller.signal.aborted) setState({ key, result });
      }).catch((error: unknown) => {
        if (!controller.signal.aborted) setState({ key, error: ledgerError(error) });
      });
    }, new URLSearchParams(query).has('q') ? 240 : 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, key]);

  return state?.key === key ? { ...state, loading: false } : { loading: true };
}

export function ledgerError(error: unknown) {
  return error instanceof Error ? error.message : 'SpendWise could not complete the transaction request.';
}

const grouping = new Intl.NumberFormat('en-IN');

export function moneyLabel(value: string, hidden = false) {
  if (hidden) return '₹ ••••';
  const negative = value.startsWith('-');
  const [whole, fraction = ''] = (negative ? value.slice(1) : value).split('.');
  return `${negative ? '−' : ''}₹${grouping.format(BigInt(whole))}.${fraction.padEnd(2, '0')}`;
}

export function directionLabel(type: CategoryType) {
  return type === 'INCOME' ? 'Income' : 'Expense';
}
