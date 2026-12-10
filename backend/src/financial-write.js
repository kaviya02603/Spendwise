import { createHash } from 'node:crypto';
import { z } from 'zod';
import { conflict, missing, parse } from './http.js';

export function financialWrite(db, userId, operation) {
  return db.$transaction(async (tx) => {
    const owners = await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
    if (!owners.length) throw missing();
    return operation(tx);
  });
}

export async function deduplicate(tx, userId, request, type, data, operation) {
  const key = parse(z.uuid(), request.get('Idempotency-Key'));
  const fingerprint = createHash('sha256').update(JSON.stringify([type, data])).digest('hex');
  const previous = await tx.financialRequest.findUnique({ where: { userId_key: { userId, key } } });
  if (previous) {
    if (previous.fingerprint !== fingerprint) throw conflict('This request key is already in use');
    return previous.response;
  }
  const result = await operation();
  await tx.financialRequest.create({
    data: { userId, key, fingerprint, response: JSON.parse(JSON.stringify(result)) },
  });
  return result;
}
