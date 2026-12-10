import { Router } from 'express';
import { z } from 'zod';
import { conflict, empty, idSchema, methods, parse, respond } from './http.js';

export const categoryType = z.enum(['INCOME', 'EXPENSE']);
export const dateOnly = z.iso.date().refine((value) => !value.startsWith('0000'));
export const money = z.string().regex(/^\d{1,12}(?:\.\d{1,2})?$/).refine((value) => /[1-9]/.test(value));
export const toDate = (value) => new Date(value + 'T00:00:00.000Z');
export const formatDate = (value) => value.toISOString().slice(0, 10);

export function resource(security, handlers) {
  const router = Router();
  const list = router.route('/');
  const item = router.route('/:id');
  function endpoint(schema, operation, status, hasId = false) {
    return async (request, response) => {
      const id = hasId ? parse(idSchema, request.params).id : undefined;
      const input = request.method === 'GET' || request.method === 'HEAD'
        ? parse(schema ?? empty, request.query)
        : (parse(empty, request.query), parse(schema ?? empty, request.body ?? {}));
      try {
        const output = await operation(request.identity.user.id, input, id, request);
        if (status === 204) return response.status(204).end();
        if (output?.meta) return response.status(status).json(output);
        return respond(response, output, status);
      } catch (error) {
        if (error.code === 'P2002') throw conflict('A matching record already exists');
        throw error;
      }
    };
  }
  const write = [security.authenticate, security.sameOrigin];
  list.get(security.authenticate, endpoint(handlers.query, handlers.list, 200));
  list.post(...write, endpoint(handlers.createSchema, handlers.create, 201));
  methods(list, 'GET, HEAD, POST');

  const allowed = [];
  if (handlers.get) {
    item.get(security.authenticate, endpoint(empty, handlers.get, 200, true));
    allowed.push('GET', 'HEAD');
  }
  if (handlers.update) {
    item.patch(...write, endpoint(handlers.updateSchema, handlers.update, 200, true));
    allowed.push('PATCH');
  }
  item.delete(...write, endpoint(empty, handlers.remove, 204, true));
  allowed.push('DELETE');
  methods(item, allowed.join(', '));
  return router;
}

export function patchOf(schema) {
  return schema.partial().refine((value) => Object.keys(value).length > 0);
}
