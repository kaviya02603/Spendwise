import { invalid, missing } from './http.js';
import { financialWrite } from './financial-write.js';

export const categoryFields = { id: true, name: true, type: true, icon: true, archived: true };

export async function requireCategory(db, userId, id, type) {
  const row = await db.category.findFirst({ where: { id, userId }, select: categoryFields });
  if (!row) throw missing();
  if (row.archived || row.type !== type) throw invalid({ categoryId: 'Choose an active category of the matching type' });
  return row;
}

export function categoryService(db) {
  return {
    list(userId, { type, q }) {
      return db.category.findMany({
        where: {
          userId,
          type,
          archived: false,
          name: q ? { contains: q.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' } : undefined,
        },
        select: categoryFields,
        orderBy: [{ type: 'asc' }, { name: 'asc' }],
      });
    },
    create: (userId, data) => db.category.create({ data: { ...data, userId }, select: categoryFields }),
    async update(userId, data, id) {
      const [row] = await db.category.updateManyAndReturn({
        where: { id, userId, archived: false }, data, select: categoryFields,
      });
      if (!row) throw missing();
      return row;
    },
    remove(userId, _input, id) {
      return financialWrite(db, userId, async (tx) => {
        const result = await tx.category.updateMany({ where: { id, userId, archived: false }, data: { archived: true } });
        if (!result.count) throw missing();
      });
    },
  };
}
