import { toDate } from './resources.js';

const orders = {
  newest: [{ occurredOn: 'desc' }, { id: 'desc' }],
  oldest: [{ occurredOn: 'asc' }, { id: 'asc' }],
  highest: [{ amount: 'desc' }, { occurredOn: 'desc' }, { id: 'desc' }],
  lowest: [{ amount: 'asc' }, { occurredOn: 'desc' }, { id: 'desc' }],
};

function filtersFor(userId, { type, categoryId, from, to, q }) {
  const literal = q?.replace(/[\\%_]/g, '\\$&');
  return {
    where: {
      userId, type, categoryId,
      occurredOn: { gte: from && toDate(from), lte: to && toDate(to) },
      description: literal ? { contains: literal, mode: 'insensitive' } : undefined,
    },
    pattern: literal ? `%${literal}%` : null,
  };
}

export async function listLedger(db, userId, filters, fields, serialize) {
  const { page, pageSize, sort, type, categoryId, from, to } = filters;
  const { where, pattern } = filtersFor(userId, filters);
  return db.$transaction(async (tx) => {
    const rows = await tx.transaction.findMany({
      where, select: fields, skip: (page - 1) * pageSize, take: pageSize, orderBy: orders[sort],
    });
    const groups = await tx.transaction.groupBy({
      where, by: ['categoryId'], _sum: { amount: true },
      orderBy: [{ _sum: { amount: 'desc' } }, { categoryId: 'asc' }],
    });
    const categoryRows = await tx.category.findMany({
      where: { userId, id: { in: groups.map((group) => group.categoryId) } },
      select: { id: true, name: true, archived: true, type: true },
    });
    const names = new Map(categoryRows.map((category) => [category.id, category.name]));
    const breakdown = groups.map((group) => ({ name: names.get(group.categoryId), amount: group._sum.amount.toFixed(2) }));
    const report = await tx.$queryRaw`
      WITH selected AS (
        SELECT occurred_on, type, amount FROM transactions
        WHERE user_id = ${userId}::uuid
          AND (${type ?? null}::category_type IS NULL OR type = ${type ?? null}::category_type)
          AND (${categoryId ?? null}::uuid IS NULL OR category_id = ${categoryId ?? null}::uuid)
          AND (${from ?? null}::date IS NULL OR occurred_on >= ${from ?? null}::date)
          AND (${to ?? null}::date IS NULL OR occurred_on <= ${to ?? null}::date)
          AND (${pattern}::text IS NULL OR description ILIKE ${pattern})
      ), periods AS (
        SELECT date_trunc('month', occurred_on)::date AS start, type, amount FROM selected
      )
      SELECT to_char(start, 'YYYY-MM') AS month, COUNT(*) AS count,
        COALESCE(SUM(amount) FILTER (WHERE type = 'INCOME'), 0)::numeric(30,2)::text AS income,
        COALESCE(SUM(amount) FILTER (WHERE type = 'EXPENSE'), 0)::numeric(30,2)::text AS expenses,
        COALESCE(SUM(CASE WHEN type = 'INCOME' THEN amount ELSE -amount END), 0)::numeric(30,2)::text AS balance
      FROM periods GROUP BY GROUPING SETS ((), (start))
      ORDER BY start DESC NULLS FIRST LIMIT 13
    `;
    const [period, ...months] = report;
    const settings = await tx.userSettings.findUnique({
      where: { userId }, select: { privacyMode: true },
    });
    const summary = type ? (await tx.$queryRaw`
      WITH period AS (
        SELECT date_trunc('month', CURRENT_TIMESTAMP AT TIME ZONE timezone)::date AS start
        FROM user_settings WHERE user_id = ${userId}::uuid
      )
      SELECT COALESCE(SUM(amount), 0)::text AS total,
        COALESCE(SUM(amount) FILTER (WHERE occurred_on >= start AND occurred_on < start + interval '1 month'), 0)::text AS current,
        COALESCE(SUM(amount) FILTER (WHERE occurred_on >= start - interval '1 month' AND occurred_on < start), 0)::text AS previous
      FROM transactions CROSS JOIN period WHERE user_id = ${userId}::uuid AND type = ${type}::category_type
    `)[0] : undefined;
    return { data: rows.map(serialize), meta: {
      page, pageSize, total: Number(period.count), breakdown, summary, categories: categoryRows,
      period: { income: period.income, expenses: period.expenses, balance: period.balance },
      months: months.reverse().map(({ month, income, expenses }) => ({ month, income, expenses })),
      privacyMode: settings?.privacyMode ?? false,
    } };
  }, { isolationLevel: 'RepeatableRead' });
}
