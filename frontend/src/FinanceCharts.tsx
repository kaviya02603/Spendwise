import { useEffect, useRef } from 'react';

export function SavingsTrend({ points, money }: {
  points: { day: string; reserved: string }[]; money: (value: string) => string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const list = points.slice(-24);
    const max = Math.max(1, ...list.map((point) => Number(point.reserved)));
    const chart = list.map((point, index) => ({
      x: 16 + index * 688 / Math.max(1, list.length - 1),
      y: 160 - 136 * Number(point.reserved) / max,
    }));
    context.clearRect(0, 0, 720, 176);
    for (const y of [24, 58, 92, 126, 160]) {
      context.beginPath();
      context.strokeStyle = '#e7ddf6';
      context.lineWidth = 1;
      context.moveTo(16, y);
      context.lineTo(704, y);
      context.stroke();
    }
    const first = chart[0];
    const last = chart.at(-1);
    if (!first || !last) return;
    context.beginPath();
    context.moveTo(first.x, 160);
    for (const point of chart) context.lineTo(point.x, point.y);
    context.lineTo(last.x, 160);
    context.fillStyle = '#e8dafa';
    context.fill();
    context.beginPath();
    context.strokeStyle = '#6335c8';
    context.lineWidth = 3;
    context.moveTo(first.x, first.y);
    for (const point of chart.slice(1)) context.lineTo(point.x, point.y);
    context.stroke();
    for (const { x, y } of chart) {
      context.beginPath();
      context.arc(x, y, 4, 0, 2 * Math.PI);
      context.fillStyle = '#6335c8';
      context.fill();
    }
  }, [points]);

  return <>
    <canvas ref={ref} className="trend" width={720} height={176} aria-hidden="true" />
    <details><summary>Savings trend values</summary>
      <ol className="series">{points.slice(-24).map(({ day, reserved }) =>
        <li key={day}><span>{day}</span><strong>{money(reserved)}</strong></li>)}</ol>
    </details>
  </>;
}

export function MonthlyBudgets({ values, money }: {
  values: { month: string; spent: string; limit: string; percent: string }[];
  money: (value: string) => string;
}) {
  const max = Math.max(...values.flatMap(({ spent, limit }) => [Number(spent), Number(limit)]));
  return <ol className="month-bars">
    {values.map(({ month, spent, limit, percent }) => <li key={month}>
      <strong>{month} · {percent}%</strong>
      <div className="budget-bars" aria-hidden="true">
        <span style={{ width: `${100 * Number(spent) / max}%` }} />
        <span style={{ width: `${100 * Number(limit) / max}%` }} />
      </div>
      <span>{money(spent)} spent of {money(limit)}</span>
    </li>)}
  </ol>;
}
