import { useEffect, useState } from 'react';
import { CartesianGrid, Bar, BarChart, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartPie, LockKeyhole, TrendingUp } from 'lucide-react';
import type { CategoryType } from './useCategories';
import { moneyLabel } from './useLedger';
import type { LedgerResult } from './useLedger';

const slices = ['#6d65e8', '#367ccf', '#1f936e', '#d16a83', '#9c6cda', '#267f9c', '#b8782d', '#7179a1'];
const axes = { fill: 'var(--muted)', fontSize: 11 };
const tooltip = { backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)', borderRadius: 10 };
const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });

function useMotion() {
  const [motion, setMotion] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setMotion(!media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return motion;
}

export function LedgerCharts({ meta, type }: { meta: LedgerResult['meta']; type?: CategoryType }) {
  const animate = useMotion();
  const { breakdown, months, period, privacyMode } = meta;
  if (privacyMode) return <div className="ledger-chart-note"><LockKeyhole size={18} aria-hidden="true" />
    Charts are hidden while privacy mode is on.</div>;
  if (!months.length) return <div className="ledger-chart-note"><TrendingUp size={18} aria-hidden="true" />
    Charts appear when transactions match your filters.</div>;

  const series = months.map((month) => ({
    ...month, plottedIncome: Number(month.income), plottedExpenses: Number(month.expenses),
  }));
  const isIncome = type === 'INCOME';
  const monthlyTitle = isIncome ? 'Income trend' : type ? 'Expense trend' : 'Monthly income and expenses';
  const breakdownTitle = isIncome ? 'Income by category' : 'Expenses by category';
  const comparison = [
    { name: 'Income', amount: period.income, plotted: Number(period.income), fill: 'var(--ledger-income)' },
    { name: 'Expenses', amount: period.expenses, plotted: Number(period.expenses), fill: 'var(--ledger-expense)' },
  ];
  const categorySeries = breakdown.slice(0, 8).map((item, index) => ({ ...item, plotted: Number(item.amount), fill: slices[index] }));
  const moneyAxis = (value: number) => '₹' + compact.format(value);

  return <div className="ledger-charts">
    <section className="ledger-panel ledger-chart" aria-label={monthlyTitle}>
      <header><TrendingUp size={18} aria-hidden="true" /><div><h2>{monthlyTitle}</h2><p>Latest 12 months with matching activity</p></div></header>
      <ResponsiveContainer width="100%" height={215} minWidth={0}>
        <LineChart data={series} margin={{ left: 6, right: 16, top: 12 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="month" tick={axes} minTickGap={18} />
          <YAxis width={62} tick={axes} tickFormatter={moneyAxis} />
          <Tooltip contentStyle={tooltip} itemStyle={{ color: 'var(--ink)' }} formatter={(_value, name, entry) =>
            moneyLabel(name === 'Income' ? entry.payload.income : entry.payload.expenses)} />
          {type !== 'EXPENSE' && <Line name="Income" dataKey="plottedIncome" stroke="var(--ledger-income)"
            strokeWidth={2.5} isAnimationActive={animate} animationDuration={400} />}
          {type !== 'INCOME' && <Line name="Expenses" dataKey="plottedExpenses" stroke="var(--ledger-expense)"
            strokeWidth={2.5} isAnimationActive={animate} animationDuration={400} />}
        </LineChart>
      </ResponsiveContainer>
      <details><summary>Monthly values</summary><ul>
        {months.map((month) => <li key={month.month}>{month.month}
          {type !== 'EXPENSE' && ' · Income ' + moneyLabel(month.income)}
          {type !== 'INCOME' && ' · Expenses ' + moneyLabel(month.expenses)}
        </li>)}
      </ul></details>
    </section>
    <section className="ledger-panel ledger-chart" aria-label={type ? breakdownTitle : 'Income versus expenses'}>
      <header><ChartPie size={18} aria-hidden="true" /><div>
        <h2>{type ? breakdownTitle : 'Income versus expenses'}</h2>
        <p>{type && breakdown.length > 8 ? 'Top eight categories in the selected period' : 'Selected period'}</p>
      </div></header>
      <ResponsiveContainer width="100%" height={215} minWidth={0}>
        {type ? <PieChart>
          <Pie data={categorySeries} dataKey="plotted" nameKey="name" innerRadius="53%" outerRadius="80%"
            stroke="var(--surface)" isAnimationActive={animate} animationDuration={400} />
          <Tooltip contentStyle={tooltip} itemStyle={{ color: 'var(--ink)' }}
            formatter={(_value, _name, entry) => moneyLabel(entry.payload.amount)} />
        </PieChart> : <BarChart data={comparison} margin={{ left: 6, right: 16, top: 12 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="name" tick={axes} />
          <YAxis width={62} tick={axes} tickFormatter={moneyAxis} />
          <Bar dataKey="plotted" radius={[5, 5, 0, 0]} maxBarSize={65} isAnimationActive={animate} animationDuration={400} />
          <Tooltip contentStyle={tooltip} itemStyle={{ color: 'var(--ink)' }}
            formatter={(_value, _name, entry) => [moneyLabel(entry.payload.amount), entry.payload.name]} />
        </BarChart>}
      </ResponsiveContainer>
      <details><summary>{type ? 'Category totals' : 'Comparison values'}</summary><ul>
        {(type ? breakdown : comparison).map(({ name, amount }, index) =>
          <li key={index}>{name} · {moneyLabel(amount)}</li>)}
      </ul></details>
    </section>
  </div>;
}
