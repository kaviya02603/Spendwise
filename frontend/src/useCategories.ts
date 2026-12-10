import { useEffect, useState } from 'react';
import { api } from './api';
import type { Data } from './api';

export type CategoryType = 'INCOME' | 'EXPENSE';
export type Category = { id: string; name: string; type: CategoryType; icon: string | null; archived: boolean };

type CategoryResult = { key: string; rows: Category[]; error: string };

export function useCategories(query: string | null, revision: number) {
  const [result, setResult] = useState<CategoryResult>();
  const key = query === null ? null : JSON.stringify([query, revision]);

  useEffect(() => {
    if (query === null || key === null) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const { data } = await api<Data<Category[]>>(query ? '/categories?' + query : '/categories', {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setResult({ key, rows: data, error: '' });
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult({ key, rows: [], error: error instanceof Error ? error.message : 'Could not load categories.' });
        }
      }
    }, new URLSearchParams(query).has('q') ? 280 : 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, key]);

  return {
    rows: result?.key === key ? result.rows : [],
    error: result?.key === key ? result.error : '',
    loading: key !== null && result?.key !== key,
  };
}
