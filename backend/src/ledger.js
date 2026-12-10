import { z } from 'zod';
import { categoryType, dateOnly, money, patchOf, resource } from './resources.js';
import { ledgerService } from './ledger-service.js';

const schema = z.strictObject({
  type: categoryType,
  categoryId: z.uuid(),
  amount: money,
  description: z.string().trim().min(1).max(200),
  occurredOn: dateOnly,
});
const update = patchOf(schema.omit({ type: true }));
const query = z.strictObject({
  type: categoryType.optional(), categoryId: z.uuid().optional(),
  from: dateOnly.optional(), to: dateOnly.optional(),
  q: z.string().trim().max(100).optional(),
  sort: z.enum(['newest', 'oldest', 'highest', 'lowest']).default('newest'),
  page: z.string().regex(/^[1-9]\d{0,5}$/).transform(Number).default(1),
  pageSize: z.string().regex(/^(?:[1-9]\d?|100)$/).transform(Number).default(25),
}).refine(({ from, to }) => !from || !to || from <= to, { path: ['to'] });

export function ledgerRoutes(db, security, verifyBalance) {
  return resource(security, { query, createSchema: schema, updateSchema: update, ...ledgerService(db, verifyBalance) });
}
