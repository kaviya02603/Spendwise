import { randomUUID } from 'node:crypto';
import express from 'express';
import helmet from 'helmet';
import { createAuthRoutes } from './auth/routes.js';
import { HttpError } from './http.js';
import { categoryRoutes } from './categories.js';
import { ledgerRoutes } from './ledger.js';
import { budgetRoutes, goalRoutes, savingRoutes, verifyReservations } from './planning.js';

export function createApp({ logger = console, auth, config, db } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use((_request, response, next) => {
    response.set('X-Request-Id', randomUUID());
    response.set('Cache-Control', 'no-store');
    next();
  });

  app.route('/health')
    .get((_request, response) => response.json({ status: 'ok' }))
    .all((_request, response) => {
      response.set('Allow', 'GET, HEAD');
      response.status(405).json({
        error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' },
      });
    });

  if (auth) {
    const security = createAuthRoutes(auth, config);
    app.use('/api/v1', (request, _response, next) => {
      const hasBody = Boolean(request.headers['transfer-encoding'])
        || Number(request.headers['content-length']) > 0;
      if (hasBody && (['GET', 'HEAD', 'DELETE'].includes(request.method) || !request.is('application/json'))) {
        return next(new HttpError(400, 'INVALID_REQUEST_BODY', 'Invalid request body'));
      }
      return next();
    });
    app.use('/api/v1', express.json({ limit: '16kb' }));
    app.use('/api/v1/auth', security.router);
    if (db) {
      app.use('/api/v1/categories', categoryRoutes(db, security));
      app.use('/api/v1/transactions', ledgerRoutes(db, security, verifyReservations));
      app.use('/api/v1/budgets', budgetRoutes(db, security));
      app.use('/api/v1/savings', savingRoutes(db, security));
      app.use('/api/v1/goals', goalRoutes(db, security));
    }
  }

  app.use((_request, response) => {
    response.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Resource unavailable' },
    });
  });

  app.use((_error, _request, response, next) => {
    if (response.headersSent) return next(_error);
    if (_error instanceof HttpError) {
      const { status, code, message, fields } = _error;
      return response.status(status).json({ error: { code, message, fields } });
    }
    if (_error.type === 'entity.parse.failed' || _error.type === 'entity.too.large') {
      const status = _error.type === 'entity.too.large' ? 413 : 400;
      return response.status(status).json({ error: { code: 'INVALID_REQUEST_BODY', message: 'Invalid request body' } });
    }
    const requestId = response.get('X-Request-Id');
    logger.error(JSON.stringify({ event: 'request_failed', requestId }));
    return response.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
    });
  });

  return app;
}
