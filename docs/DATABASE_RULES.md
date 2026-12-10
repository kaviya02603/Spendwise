# Database and financial rules

Use PostgreSQL with Prisma as proposed. Normalize to 3NF where suitable. Use UUID primary keys, foreign keys, NOT NULL, UNIQUE and CHECK constraints according to the domain. Use same-owner foreign keys or equivalent transactional checks for all owned references. Preserve referential integrity with restrictive deletion and approved archive/reversal behavior. Use snake_case, explicit projections, parameterized values, allowlisted dynamic identifiers and bounded pagination. Pool connections with separate least-privilege runtime and migration identities where practical. Normal runtime must use a non-superuser. Evaluate row-level security as defense in depth with explicit pool and role tests if adopted.

Keep ordered versioned migrations. Review generated SQL and impact on existing data, and test fresh installs, upgrades and rollback or restore paths. Review query plans before adding indexes. The PDF proposes ownership-first indexes on transaction date and category/date, bill due date and notification read state. Inspect actual usage before tuning. Follow the [release and recovery runbook](DEPLOYMENT.md).

## Money and dates

The proposal uses INR `NUMERIC(14,2)` and decimal strings in JSON. Use exact arithmetic on the server. Validate scale, range, positivity and calendar dates before writes. Use date-only values for ledger and due dates, UTC for audit timestamps and the configured time zone for calendar periods (proposal default Asia/Kolkata). Approve rounding and reporting boundaries before implementation.

From PDF p. 33, ledger balance equals cumulative income minus expenses through the reporting date. Reserved savings equals allocations minus withdrawals. Available balance equals ledger balance minus reserved savings. Goal contributions are a subset of savings. Budget usage is matching monthly expense divided by the limit. Commitments count as expenses only through the linked payment. Derive totals from canonical records and reconcile changes and reversals across every dependent view.

Use transactions and consistent lock order for concurrent writes and reserved-balance checks. Use idempotency and uniqueness appropriate to the approved operation and roll back on failure. Reject edits that break reserved balances. Apply controlled reversal for linked payments and subscriptions, with one payment per bill and one bill per occurrence. Define an audit mechanism for sensitive changes and document changes to history. Transfers, refunds and adjustments require approved semantics. Never silently mutate user records or fabricate production data.

[PostgreSQL documentation](https://www.postgresql.org/docs/current/)
