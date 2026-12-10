import { createHash } from 'node:crypto';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { empty, invalid, parse, respond, methods, HttpError } from '../http.js';

const legacyPassword = z.string().max(72).refine((value) => {
  const bytes = Buffer.byteLength(value);
  return bytes >= 12 && bytes <= 72;
});
const credentials = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: legacyPassword,
});
const registration = credentials.extend({
  fullName: z.string().trim().min(1).max(100),
  password: z.string(),
});
const commonPasswords = new Set([
  '123456789012345', '1234567890123456', 'passwordpassword',
  'password123456789', 'qwertyuiopasdfgh', 'iloveyouiloveyou',
]);

function validateNewPassword(request, _response, next) {
  const { password } = request.input;
  if (!password.isWellFormed()) {
    return next(invalid({ password: 'Enter a password with valid text characters.' }));
  }
  if ([...password].length < 15) {
    return next(invalid({ password: 'Use at least 15 characters.' }));
  }
  if (Buffer.byteLength(password) > 72) {
    return next(invalid({ password: 'This password is too long for the current system. Try fewer emojis or a shorter passphrase.' }));
  }
  if (commonPasswords.has(password.toLowerCase())) {
    return next(invalid({ password: 'This password is commonly used. Choose a different passphrase.' }));
  }
  return next();
}

export function createAuthRoutes(auth, { origin, secure }) {
  const router = Router();
  const cookieName = secure ? '__Host-spendwise' : 'spendwise';
  const cookie = { httpOnly: true, secure, sameSite: 'strict', path: '/' };
  const limited = (_request, _response, next) => next(new HttpError(429, 'RATE_LIMITED', 'Try again later'));
  const byIp = rateLimit({ windowMs: 15 * 60_000, limit: 30, handler: limited, standardHeaders: 'draft-8' });
  const byAccount = rateLimit({
    windowMs: 15 * 60_000, limit: 12, handler: limited, standardHeaders: 'draft-8',
    keyGenerator: (request) => createHash('sha256').update(request.input.email).digest('hex'),
    skipSuccessfulRequests: true,
  });

  function sameOrigin(request, _response, next) {
    if (request.get('Origin') !== origin || request.get('X-SpendWise-Request') !== '1') {
      return next(new HttpError(403, 'CSRF_REJECTED', 'Request origin could not be verified'));
    }
    return next();
  }

  async function authenticate(request, _response, next) {
    const token = request.get('Cookie')?.split(';').map((value) => value.trim())
      .find((value) => value.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
    request.identity = await auth.verify(token);
    next();
  }

  function validate(schema) {
    return (request, _response, next) => {
      parse(empty, request.query);
      request.input = parse(schema, request.body ?? {});
      next();
    };
  }

  function signIn(action, status) {
    return async (request, response) => {
      const { token, user } = await action(request.input);
      response.cookie(cookieName, token, { ...cookie, maxAge: 30 * 60_000 });
      return respond(response, user, status);
    };
  }

  methods(router.route('/register').post(sameOrigin, byIp, validate(registration), byAccount, validateNewPassword, signIn(auth.register, 201)), 'POST');
  methods(router.route('/login').post(sameOrigin, byIp, validate(credentials), byAccount, signIn(auth.login, 200)), 'POST');
  methods(router.route('/logout').post(sameOrigin, authenticate, validate(empty), async (request, response) => {
    await auth.logout(request.identity);
    response.clearCookie(cookieName, cookie);
    response.status(204).end();
  }), 'POST');
  methods(router.route('/me').get(authenticate, validate(empty), (request, response) => {
    respond(response, request.identity.user);
  }), 'GET, HEAD');
  return { router, authenticate, sameOrigin };
}
