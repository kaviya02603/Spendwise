import { createApp } from './app.js';
import { loadEnvFile } from 'node:process';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.ts';
import { createAuthService } from './auth/service.js';

try {
  loadEnvFile(new URL('../.env', import.meta.url));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const { DATABASE_URL, JWT_SECRET, APP_ORIGIN, NODE_ENV } = process.env;
const secure = NODE_ENV === 'production';
const missing = ['DATABASE_URL', 'APP_ORIGIN', 'JWT_SECRET'].filter((name) => !process.env[name]);
if (missing.length) {
  throw new Error(`Set ${missing.join(', ')} in backend/.env or the process environment.`);
}
if (Buffer.byteLength(JWT_SECRET) < 32 || JWT_SECRET === 'REPLACE_WITH_A_RANDOM_SECRET') {
  throw new Error('JWT_SECRET must be a generated secret of at least 32 bytes.');
}
const origin = URL.parse(APP_ORIGIN);
const databaseUrl = URL.parse(DATABASE_URL);
if (!databaseUrl || !['postgres:', 'postgresql:'].includes(databaseUrl.protocol)) {
  throw new Error('DATABASE_URL must be a PostgreSQL connection URL.');
}
if (!origin || origin.origin !== APP_ORIGIN || !['http:', 'https:'].includes(origin.protocol)
  || (secure && origin.protocol !== 'https:')) {
  throw new Error('APP_ORIGIN must be an exact origin and use HTTPS in production.');
}

const port = Number(process.env.PORT ?? '3000');
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: DATABASE_URL, connectionTimeoutMillis: 5000 }),
  errorFormat: 'minimal',
});
try {
  await Promise.all([
    db.user.findFirst({ select: { id: true, tokenVersion: true } }),
    db.userSettings.findFirst({ select: { userId: true } }),
    db.session.findFirst({ select: { id: true } }),
    db.category.findFirst({ select: { id: true } }),
  ]);
} catch {
  await db.$disconnect();
  throw new Error('Cannot access the authentication tables in PostgreSQL. Check DATABASE_URL, role permissions, and run npm run db:deploy.');
}
const auth = await createAuthService(db, JWT_SECRET);
const server = createApp({ auth, db, config: { origin: APP_ORIGIN, secure } }).listen(port, '127.0.0.1', () => {
  console.info(JSON.stringify({ event: 'server_listening', port }));
});

server.headersTimeout = 10_000;
server.requestTimeout = 20_000;

function shutDown() {
  const deadline = setTimeout(() => server.closeAllConnections(), 10_000);
  deadline.unref();
  server.close(async (error) => {
    if (error) process.exitCode = 1;
    try {
      await db.$disconnect();
    } catch {
      process.exitCode = 1;
    } finally {
      clearTimeout(deadline);
    }
  });
}

process.once('SIGINT', shutDown);
process.once('SIGTERM', shutDown);
