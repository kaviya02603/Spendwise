import { z } from 'zod';

export class HttpError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    Object.assign(this, { status, code, fields });
  }
}

export const invalid = (fields) => new HttpError(400, 'VALIDATION_ERROR', 'Invalid input', fields);
export const unauthorized = () => new HttpError(401, 'UNAUTHENTICATED', 'Authentication required');
export const missing = () => new HttpError(404, 'NOT_FOUND', 'Resource unavailable');
export const conflict = (message) => new HttpError(409, 'CONFLICT', message);

export function parse(schema, value) {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw invalid(Object.fromEntries(result.error.issues.map((issue) => [
    issue.path.join('.') || 'request', issue.code === 'unrecognized_keys'
      ? 'Contains unexpected fields' : 'Invalid or missing value',
  ])));
}

export const empty = z.strictObject({});
export const idSchema = z.strictObject({ id: z.uuid() });

export function respond(response, data, status = 200) {
  return response.status(status).json({ data });
}

export function methods(route, allowed) {
  route.all((_request, response) => {
    response.set('Allow', allowed);
    response.status(405).json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } });
  });
}
