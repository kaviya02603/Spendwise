import { missing } from './http.js';
import { requireCategory, categoryFields } from './categories.js';
import { formatDate, toDate } from './resources.js';
import { deduplicate, financialWrite } from './financial-write.js';
import { listLedger } from './ledger-report.js';

const fields = {
  id: true, type: true, categoryId: true, amount: true, description: true, occurredOn: true,
  category: { select: categoryFields },
};
const serialize = (row) => ({ ...row, amount: row.amount.toFixed(2), occurredOn: formatDate(row.occurredOn) });

async function owned(db, userId, id) {
  const row = await db.transaction.findFirst({ where: { userId, id }, select: fields });
  if (!row) throw missing();
  return row;
}

export function ledgerService(db, verifyBalance = async () => {}) {
  return {
    list: (userId, input) => listLedger(db, userId, input, fields, serialize),
    async get(userId, _input, id) {
      return serialize(await owned(db, userId, id));
    },
    create(userId, input, _id, request) {
      return financialWrite(db, userId, (tx) => deduplicate(tx, userId, request, 'transaction', input, async () => {
        await requireCategory(tx, userId, input.categoryId, input.type);
        const row = await tx.transaction.create({
          data: { ...input, userId, occurredOn: toDate(input.occurredOn) }, select: fields,
        });
        await verifyBalance(tx, userId);
        return serialize(row);
      }));
    },
    update(userId, input, id) {
      return financialWrite(db, userId, async (tx) => {
        const row = await owned(tx, userId, id);
        if (input.categoryId && input.categoryId !== row.categoryId) {
          await requireCategory(tx, userId, input.categoryId, row.type);
        }
        const updated = await tx.transaction.update({
          where: { id, userId }, data: { ...input, occurredOn: input.occurredOn && toDate(input.occurredOn) },
          select: fields,
        });
        await verifyBalance(tx, userId);
        return serialize(updated);
      });
    },
    remove(userId, _input, id) {
      return financialWrite(db, userId, async (tx) => {
        const result = await tx.transaction.deleteMany({ where: { id, userId } });
        if (!result.count) throw missing();
        await verifyBalance(tx, userId);
      });
    },
  };
}
