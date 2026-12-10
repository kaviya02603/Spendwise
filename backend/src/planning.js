import { z } from 'zod';
import { conflict, missing } from './http.js';
import { requireCategory, categoryFields } from './categories.js';
import { dateOnly, formatDate, money, patchOf, resource, toDate } from './resources.js';
import { deduplicate, financialWrite } from './financial-write.js';

const monthValue = z.string().regex(/^(?!0000)\d{4}-(?:0[1-9]|1[0-2])$/);
const budgetSchema = z.strictObject({ month: monthValue, categoryId: z.uuid(), limitAmount: money });
const savingSchema = z.strictObject({
  direction: z.enum(['ALLOCATE', 'WITHDRAW']), amount: money, occurredOn: dateOnly,
  goalId: z.uuid().nullable().optional(), note: z.string().trim().max(200).optional(),
});
const goalSchema = z.strictObject({
  title: z.string().trim().min(1).max(100), targetAmount: money,
  deadline: dateOnly.nullable().optional(),
});

const budgetFields = {
  id: true, month: true, categoryId: true, limitAmount: true, category: { select: categoryFields },
};
const savingFields = { id: true, direction: true, amount: true, occurredOn: true, note: true, goalId: true };
const goalFields = { id: true, title: true, deadline: true, targetAmount: true, archived: true };

export async function verifyReservations(tx, userId) {
  const [result] = await tx.$queryRaw`
    WITH events AS (
      SELECT occurred_on AS day,
        CASE WHEN type = 'INCOME' THEN amount ELSE -amount END AS ledger,
        0::numeric AS reserved
      FROM transactions WHERE user_id = ${userId}::uuid
      UNION ALL
      SELECT occurred_on, 0::numeric, CASE WHEN direction = 'ALLOCATE' THEN amount ELSE -amount END
      FROM savings WHERE user_id = ${userId}::uuid
    ), days AS (
      SELECT day, SUM(ledger) AS ledger, SUM(reserved) AS reserved FROM events GROUP BY day
    ), balances AS (
      SELECT SUM(ledger) OVER (ORDER BY day) AS ledger, SUM(reserved) OVER (ORDER BY day) AS reserved FROM days
    ), goal_days AS (
      SELECT goal_id, occurred_on,
        SUM(CASE WHEN direction = 'ALLOCATE' THEN amount ELSE -amount END) AS movement
      FROM savings WHERE user_id = ${userId}::uuid GROUP BY goal_id, occurred_on
    ), goal_balances AS (
      SELECT SUM(movement) OVER (PARTITION BY goal_id ORDER BY occurred_on) AS saved FROM goal_days
    )
    SELECT EXISTS (SELECT 1 FROM balances WHERE reserved < 0 OR (reserved > 0 AND reserved > ledger))
        OR EXISTS (SELECT 1 FROM goal_balances WHERE saved < 0) AS invalid
  `;
  if (result.invalid) throw conflict('This change would invalidate reserved savings');
}

function asBudget(row, spent = row.limitAmount.mul(0)) {
  const remaining = row.limitAmount.minus(spent);
  return {
    ...row, month: formatDate(row.month).slice(0, 7), limitAmount: row.limitAmount.toFixed(2),
    spent: spent.toFixed(2), remaining: remaining.toFixed(2),
    usagePercent: spent.div(row.limitAmount).mul(100).toFixed(2),
    atLimit: remaining.lte(0),
  };
}

async function budgetUsage(tx, userId, rows) {
  if (!rows.length) return [];
  const totals = await tx.$queryRaw`
    SELECT b.id, COALESCE(SUM(t.amount), 0) AS spent
    FROM budgets b
    LEFT JOIN transactions t ON t.user_id = b.user_id AND t.category_id = b.category_id
      AND t.type = 'EXPENSE' AND t.occurred_on >= b.month AND t.occurred_on < b.month + interval '1 month'
    WHERE b.user_id = ${userId}::uuid GROUP BY b.id
  `;
  const byId = new Map(totals.map((row) => [row.id, row.spent]));
  return rows.map((row) => asBudget(row, byId.get(row.id)));
}

async function removeOwned(model, userId, id) {
  const { count } = await model.deleteMany({ where: { userId, id } });
  if (!count) throw missing();
}

export function budgetRoutes(db, security) {
  return resource(security, {
    query: z.strictObject({ month: monthValue.optional() }),
    createSchema: budgetSchema, updateSchema: patchOf(budgetSchema),
    list(userId, { month }) {
      return db.$transaction(async (tx) => {
        const rows = await tx.budget.findMany({
          where: { userId, month: month && toDate(month + '-01') }, select: budgetFields,
          orderBy: [{ month: 'desc' }, { id: 'desc' }],
        });
        const data = await budgetUsage(tx, userId, rows);
        const months = new Map();
        for (const [index, budget] of data.entries()) {
          const amount = rows[index].limitAmount;
          const current = months.get(budget.month) ?? { spent: amount.mul(0), limit: amount.mul(0) };
          months.set(budget.month, { spent: current.spent.plus(budget.spent), limit: current.limit.plus(amount) });
        }
        return {
          data,
          meta: { months: [...months.entries()].map(([month, item]) => ({
            month, spent: item.spent.toFixed(2), limit: item.limit.toFixed(2),
            percent: item.spent.div(item.limit).mul(100).toFixed(2),
          })) },
        };
      }, { isolationLevel: 'RepeatableRead' });
    },
    create(userId, input) {
      return financialWrite(db, userId, async (tx) => {
        await requireCategory(tx, userId, input.categoryId, 'EXPENSE');
        const row = await tx.budget.create({
          data: { ...input, userId, month: toDate(input.month + '-01') }, select: budgetFields,
        });
        return (await budgetUsage(tx, userId, [row]))[0];
      });
    },
    update(userId, input, id) {
      return financialWrite(db, userId, async (tx) => {
        if (input.categoryId) await requireCategory(tx, userId, input.categoryId, 'EXPENSE');
        const [row] = await tx.budget.updateManyAndReturn({
          where: { userId, id }, data: { ...input, month: input.month && toDate(input.month + '-01') },
          select: budgetFields,
        });
        if (!row) throw missing();
        return (await budgetUsage(tx, userId, [row]))[0];
      });
    },
    remove: (userId, _input, id) => financialWrite(db, userId, (tx) => removeOwned(tx.budget, userId, id)),
  });
}

const asSaving = (row) => ({ ...row, occurredOn: formatDate(row.occurredOn), amount: row.amount.toFixed(2) });

export function savingRoutes(db, security) {
  return resource(security, {
    createSchema: savingSchema,
    async list(userId) {
      const [rows, trend] = await db.$transaction([
        db.saving.findMany({
          where: { userId }, select: savingFields, orderBy: [{ occurredOn: 'desc' }, { id: 'desc' }],
        }),
        db.$queryRaw`
          SELECT occurred_on::text AS day,
            SUM(SUM(CASE WHEN direction = 'ALLOCATE' THEN amount ELSE -amount END))
              OVER (ORDER BY occurred_on) AS reserved
          FROM savings WHERE user_id = ${userId}::uuid GROUP BY occurred_on ORDER BY occurred_on
        `,
      ], { isolationLevel: 'RepeatableRead' });
      return {
        data: rows.map(asSaving),
        meta: { trend: trend.map((point) => ({ day: point.day, reserved: point.reserved.toFixed(2) })) },
      };
    },
    create(userId, input, _id, request) {
      return financialWrite(db, userId, (tx) => deduplicate(tx, userId, request, 'saving', input, async () => {
        if (input.goalId) {
          const goal = await tx.financialGoal.findFirst({
            where: { userId, id: input.goalId }, select: { archived: true },
          });
          if (!goal) throw missing();
          if (goal.archived && input.direction === 'ALLOCATE') throw conflict('This goal is archived');
        }
        const row = await tx.saving.create({
          data: { ...input, userId, occurredOn: toDate(input.occurredOn) }, select: savingFields,
        });
        await verifyReservations(tx, userId);
        return asSaving(row);
      }));
    },
    remove(userId, _input, id) {
      return financialWrite(db, userId, async (tx) => {
        await removeOwned(tx.saving, userId, id);
        await verifyReservations(tx, userId);
      });
    },
  });
}

async function goalProgress(tx, userId, rows) {
  if (!rows.length) return [];
  const totals = await tx.$queryRaw`
    SELECT goal_id AS id, SUM(CASE WHEN direction = 'ALLOCATE' THEN amount ELSE -amount END) AS saved
    FROM savings WHERE user_id = ${userId}::uuid AND goal_id IS NOT NULL GROUP BY goal_id
  `;
  const byId = new Map(totals.map((row) => [row.id, row.saved]));
  return rows.map((row) => {
    const saved = byId.get(row.id) ?? row.targetAmount.mul(0);
    return {
      ...row, deadline: row.deadline && formatDate(row.deadline), targetAmount: row.targetAmount.toFixed(2),
      saved: saved.toFixed(2), progressPercent: saved.div(row.targetAmount).mul(100).toFixed(2),
    };
  });
}

function goalData(input) {
  return { ...input, deadline: input.deadline ? toDate(input.deadline) : input.deadline };
}

export function goalRoutes(db, security) {
  return resource(security, {
    createSchema: goalSchema, updateSchema: patchOf(goalSchema),
    list(userId) {
      return db.$transaction(async (tx) => goalProgress(tx, userId, await tx.financialGoal.findMany({
        where: { userId }, select: goalFields, orderBy: [{ archived: 'asc' }, { title: 'asc' }, { id: 'asc' }],
      })), { isolationLevel: 'RepeatableRead' });
    },
    create(userId, input) {
      return financialWrite(db, userId, async (tx) => {
        const row = await tx.financialGoal.create({ data: { ...goalData(input), userId }, select: goalFields });
        return (await goalProgress(tx, userId, [row]))[0];
      });
    },
    update(userId, input, id) {
      return financialWrite(db, userId, async (tx) => {
        const [row] = await tx.financialGoal.updateManyAndReturn({
          where: { id, userId, archived: false }, data: goalData(input), select: goalFields,
        });
        if (!row) throw missing();
        return (await goalProgress(tx, userId, [row]))[0];
      });
    },
    remove(userId, _input, id) {
      return financialWrite(db, userId, async (tx) => {
        const { count } = await tx.financialGoal.updateMany({
          where: { id, userId, archived: false }, data: { archived: true },
        });
        if (!count) throw missing();
      });
    },
  });
}
