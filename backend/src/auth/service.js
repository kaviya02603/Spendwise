import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { defaultCategories } from './default-categories.js';
import { conflict, unauthorized, HttpError } from '../http.js';

const sessionSeconds = 30 * 60;
const bcryptCost = 12;
const publicUser = { id: true, email: true, fullName: true };

export async function createAuthService(db, secret) {
  const claims = { algorithms: ['HS256'], issuer: 'spendwise', audience: 'spendwise-web' };
  const dummyHash = await bcrypt.hash('unused credential timing check', bcryptCost);

  async function issue(tx, user) {
    const expiresAt = new Date(Date.now() + sessionSeconds * 1000);
    const session = await tx.session.create({ data: { userId: user.id, expiresAt } });
    const token = jwt.sign({ version: user.tokenVersion }, secret, {
      subject: user.id, jwtid: session.id, issuer: claims.issuer, audience: claims.audience,
      expiresIn: sessionSeconds, algorithm: 'HS256',
    });
    const { id, email, fullName } = user;
    return { token, user: { id, email, fullName } };
  }

  return {
    async register({ fullName, email, password }) {
      const passwordHash = await bcrypt.hash(password, bcryptCost);
      try {
        return await db.$transaction(async (tx) => {
          const user = await tx.user.create({
            data: {
              fullName, email, passwordHash, settings: { create: {} },
              categories: { createMany: { data: defaultCategories } },
            },
            select: { ...publicUser, tokenVersion: true },
          });
          return issue(tx, user);
        });
      } catch (error) {
        if (error.code === 'P2002') throw conflict('Unable to register with the supplied details');
        throw error;
      }
    },
    async login({ email, password }) {
      const user = await db.user.findUnique({
        where: { email }, select: { ...publicUser, passwordHash: true, tokenVersion: true },
      });
      const matches = await bcrypt.compare(password, user?.passwordHash ?? dummyHash);
      if (!user || !matches) throw new HttpError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
      return issue(db, user);
    },
    async verify(token) {
      if (!token) throw unauthorized();
      let payload;
      try {
        payload = jwt.verify(token, secret, claims);
      } catch {
        throw unauthorized();
      }
      if (typeof payload !== 'object' || !payload.jti || !payload.sub
        || !Number.isInteger(payload.exp) || !Number.isInteger(payload.version)) throw unauthorized();
      const session = await db.session.findFirst({
        where: {
          id: payload.jti, userId: payload.sub, expiresAt: { gt: new Date() },
          user: { tokenVersion: payload.version },
        },
        select: { id: true, user: { select: publicUser } },
      });
      if (!session) throw unauthorized();
      return { sessionId: session.id, user: session.user };
    },
    async logout({ sessionId, user }) {
      await db.session.deleteMany({ where: { id: sessionId, userId: user.id } });
    },
  };
}
