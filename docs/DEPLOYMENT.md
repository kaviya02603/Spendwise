# Deployment and recovery

The backend foundation has local migration, test and start scripts. CI workflows and hosting remain pending. Keep separately scoped development, test and production databases, origins and secrets. Commit lockfiles and placeholder-only environment examples. Ignore real environment files, dumps and generated artifacts. Validate environment values at startup. The PDF proposes DATABASE_URL, JWT_SECRET, NODE_ENV, APP_ORIGIN and a public frontend API base URL.

From `backend/`, install with `npm ci --ignore-scripts` and run `npm test` for the Express scaffold. Set `DATABASE_URL` to an isolated PostgreSQL database using the migration role, then run `npm run db:validate` and `npm run db:deploy`. On the disposable test database, run `psql -X -v ON_ERROR_STOP=1 -f tests/identity-schema.sql` with the appropriate connection parameters. The fixture transaction rolls back. `npm start` runs the local server on loopback, port 3000 by default. `GET /health` is liveness only.

1. After manifests exist, run `npm ci` from each package owning a lockfile. Document actual development and production npm script names and required versions once added. Run configured lint, formatting, tests and frontend production build (proposed `npm run build`). Use the backend's documented start script once present.
2. Configure CI to run reproducible installation, lint, tests with isolated PostgreSQL, build, dependency audit, secret scanning and static analysis. Minimize workflow permissions, review actions, avoid production credentials in untrusted jobs and redact output.
3. Select an approved host and stage the same artifacts and migration sequence. Enforce HTTPS, private database networking where practical, certificate verification, safe proxy trust and restrained health responses. Validate CORS, cookies, CSRF, pool limits and readiness.
4. Require explicit deployment approval. Capture a protected, encrypted pre-migration backup or managed snapshot, note the restore point, rehearse restore on isolated PostgreSQL and verify representative counts and constraint health. Use an approved migration identity and the installed Prisma CLI's `migrate deploy` after validating the exact invocation. Keep development seeds out of production.
5. Roll out compatible artifacts, verify registration/login, persistence, user isolation and health through approved smoke checks. Monitor redacted errors and latency against the staging baseline.
6. If migration or smoke checks fail, halt rollout. Revert to the previous artifact if schema-compatible. Otherwise use the rehearsed forward fix, reversible migration or authorized restore. For restore, check recovery point and impact of newer writes, restore into isolation, verify integrity and only then perform the approved cutover.

Agree backup cadence, retention, encryption access, recovery targets and restoration owners before release.

[PostgreSQL documentation](https://www.postgresql.org/docs/current/)
