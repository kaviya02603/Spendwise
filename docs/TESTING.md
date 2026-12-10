# Testing and quality assurance

Map approved acceptance criteria to automated checks and targeted manual evidence. Use isolated PostgreSQL, separate test credentials and synthetic fixtures with at least two accounts. Use existing scripts and runners when introduced. Vitest, React Testing Library, Supertest and Playwright are candidates subject to dependency review. The PDF pp. 43–45 lists planned T01–T15 and records them as unexecuted.

| Layer | Verification focus |
| --- | --- |
| Unit | Decimal scale, totals, budget percentages, goal progress, date boundaries, malformed inputs and zero denominators. |
| Service and PostgreSQL integration | Foreign keys, constraints, migrations and recovery, rollback on failures, data ownership, archives, duplicate submissions and concurrency barriers. |
| API | Status and schema, auth, ownership, pagination, conflicts, forbidden methods, sanitized errors and database unavailability. |
| End-to-end and regression | Register through login, ledger, budget, savings, bills and reporting. Verify reload persistence, reversal, linked totals and existing behavior. |
| UI and accessibility | Keyboard-only paths, focus, labels, announcements, contrast, reduced motion and 360/768/1440 px layouts. |
| Performance | Measure representative lists and dashboard on synthetic data. The proposal targets under 500 ms locally with 10,000 records. Record environment, sample size and measurement method. |

Required defensive checks include unauthenticated access, invalid/expired/revoked tokens, cross-account ID and relationship access, unauthorized privileged operations if applicable, unexpected fields, injection-like and markup-like text handled safely, CSRF where applicable, duplicate transactions and charges, concurrent financial writes, invalid amounts, DB outages, information leakage and incorrect totals. Confirm that rejected requests leave state unchanged. Validate secure response headers and browser behavior in a production-like environment.

Run lint, format checks, applicable type checks, relevant tests and production builds before completing a module. Record commands, environment, exit results, observed failures, skipped checks and open issues. Phase 1 repository has no application test or build entry points.
