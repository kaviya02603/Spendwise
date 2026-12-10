# Module 03 — Transaction Ledger

**Purpose and ownership.** Keep the canonical owned INR transaction ledger. Source features are **Income Management (FR-03)**, **Expense Management (FR-04)** and **Transaction History (FR-05)**. See PDF pp. 7–9, 22, 26, 29, 33 and 35.

## Functionality and submodules

- **Income Management.** Add, list, edit and delete income with a source, amount, date and owned income category. Use the common ledger with type INCOME. Update history and downstream reporting after changes.
- **Expense Management.** Add, list, edit and delete expenses with a description, amount, date and owned expense category. Show category breakdowns and recent expenses. Changes affect budget and reporting reads. Linked bill expenses follow Module 06's controlled reversal flow.
- **Transaction History.** Browse, search and filter by direction, category and date range. Paginate with stable date/ID ordering. Use the same record and write service as Income and Expense. Contribute matching owned rows to global search.

## Inputs, outputs and API

| Method and path | Inputs | Output |
| --- | --- | --- |
| GET /transactions | type, categoryId, from, to, q, page, pageSize, sort | Owned rows, total count and selected-period reporting; page size capped at 100 |
| GET /transactions/:id | Identifier | Owned transaction |
| POST /transactions | type, categoryId, amount, description, occurredOn | Created row |
| PATCH /transactions/:id | Identifier and allowlisted transaction fields | Updated row |
| DELETE /transactions/:id | Identifier | 204 for permitted deletion |

## Data, frontend and backend

- **PostgreSQL.** Own `transactions`, including UUID, owner/category relationship, direction, positive `NUMERIC(14,2)`, description up to 200 characters, `occurred_on` date and audit timestamps. The complete proposal includes a nullable, unique `bill_id` for at most one expense per paid bill. Index owner/date and owner/category/date. Pass monetary values as decimal strings.
- **React.** Income summary cards, source form and table. Expense form, donut breakdown and recent list. History search, filters, table, paging and edit/delete controls. Retain accessible text alternatives for charts and clear pending, empty, success and error states.
- **Express.** One validation, query and transaction service. Serialize writes that affect reservations and run Module 05 integrity checks before committing. Expose exact ledger totals and category/month aggregations to consumers without creating competing ledger stores. Preserve ordinary overspending when it does not consume reserved savings.

## Dependencies, boundary and security

Requires Module 01 identity and Module 02 validation. Modules 04, 05 and 07 read ledger values. Module 06 integrates through the ledger service inside its atomic payment operation. Module 03 owns ledger storage and transaction write rules while Module 06 owns the payment workflow. Stage the nullable bill link when Module 06's schema is available. Use scoped parameterized queries, allowlisted fields, checked date ranges and duplicate-write safeguards. Return 404 for unavailable records. Reject any edit or deletion that breaks reservation invariants.

**Acceptance.** Trace PDF T03–T05. Verify two-account isolation, invalid money/date handling, stable pagination, exact INR 10,000 income minus INR 3,000 expense yielding INR 7,000, and downstream recalculation after edits and deletions.

## User workflows

1. Income and Expense open type-specific entry forms using the same ledger API and active matching category choices.
2. The caller sends a valid date-only value, description, exact INR amount and category ID with the write identity supplied by the API contract.
3. The service validates ownership and direction, then commits once. Income, Expense and History read the same row.
4. History combines text search, type, category and dates, applies stable order and supports owned item lookup.
5. Edits and deletes recompute downstream results and recheck reservations before commit.
6. A bill-linked expense uses Module 06's reverse operation. The original proposal includes the bill link for that integration.

## API outcomes and request handling

| Case | Result |
| --- | --- |
| Scoped query or item read | 200 Data; list also returns page metadata and stable date/ID order |
| Valid create | 201 with persisted row |
| Valid update / delete | 200 with updated row / 204 |
| Invalid amount, date, field, direction or page size | 400 with field-safe error |
| Missing session / invalid request origin on write | 401 / 403 |
| Unavailable transaction or unrelated category ID | 404 when resource ownership cannot be established |
| Write would violate savings, payment or idempotency invariants | 409, no mutation |

The current route accepts an optional pageSize from 1–100 and defaults to 25. Current PATCH keeps transaction type immutable.
The optional sort values are `newest` (default), `oldest`, `highest` and `lowest`. Date and ID break ties consistently. The list retains the existing breakdown and direction-specific summary. Additional metadata includes the exact income, expense and net amounts for all matching records, up to 12 months with matching activity, category labels including archived references, and the account's privacy-mode flag. Current-month totals retain the account timezone and remain independent of the selected filters.
The current create API requires an Idempotency-Key UUID. Replaying an identical request with the same owner and key returns the stored result; changed input with that key conflicts.
Treat dates as valid calendar days. Reject reversed ranges, unknown query fields and wildcard interpretation of literal search characters.
Exact money strings must represent positive INR within the precision and scale of NUMERIC(14,2). Reject excess scale rather than rounding a write.

## Fields and access paths

| Field or store | Rule |
| --- | --- |
| transactions.id, user_id | UUID row identity and account FK |
| category_id, type | Composite same-owner and matching-direction reference |
| amount | Positive NUMERIC(14,2); decimal-string API |
| description, occurred_on | Required text up to 200; financial date |
| bill_id, when commitments are integrated | Optional unique bill FK; one payment per bill |
| financial_requests, current implementation | Owner/key primary key, request fingerprint and replay projection |

- Keep owner/date/ID and owner/category/date indexes aligned with scoped queries. Never fetch all rows to page client-side.
- Ensure list and count observe a consistent snapshot where appropriate. Authorize both base rows and aggregate data.
- Use owner-scoped parameterized reads and a transaction for writes and reservation checks. Coordinate the same lock order with [Savings](MODULE_05.md) and [Commitments](MODULE_06.md).
- Ledger balance through the reporting cutoff is Income − Expenses. Preserve ordinary overspending only while reserved amounts remain backed.
- Reconcile edits, deletions, expense category changes and payment reversal in [Budget](MODULE_04.md) and [Reporting](MODULE_07.md). Keep the ledger authoritative.

## UI, edge cases and completion checks

- Provide accessible labelled dates and money inputs, visible current filters, understandable counts and usable pagination.
- Render historical categories, literal descriptions and server amounts safely. Preserve an accessible category-breakdown alternative.
- Announce update/delete conflicts and allow safe retry after connection loss using the same create key.
- Check first/last page, equal-date ordering, empty filters, archived references, duplicate clicks, repeated keys and failed writes.

| Check | Required observable result |
| --- | --- |
| T03 | Account B cannot read Account A's transaction by ID. |
| T04 | INR 10,000 income and INR 3,000 expense reconcile to INR 7,000. |
| T05 | Invalid money persists nothing. Apply approved 400 in place of the PDF's 422. |
| Repeat and concurrency | Identical retry writes one row. Reservation-breaking concurrent changes fail without eroding reserved funds. |
| Downstream consistency | Edits and deletes update usage and reporting. Linked payment reversal cannot be replaced with a direct delete. |

- Confirm future bill-link integration, financial-request retention and any date-range policy beyond the current implemented contract.
- Done requires one ledger write path, owned projections, exact data reconciliation, stable filters, safe retries and the shared [Definition of Done](../DEFINITION_OF_DONE.md).
