# Module 04 — Budget Management

**Purpose and ownership.** Set one monthly spending limit per owned expense category and compute usage from ledger expenses. Source feature is **Budget Management (FR-07)**. See PDF pp. 11, 26, 29, 33 and 36.

## Functionality and submodules

- **Limits.** List and maintain monthly expense-category limits, with create, edit and delete operations.
- **Usage.** Sum actual matching expenses for the period and show spent, remaining, percentage and threshold warnings. Ledger changes, including bill payments and reversals when integrated, immediately affect computed usage.
- **Warning input.** Supply threshold/usage results to Module 08, which owns reminder text, persistence and deduplication. The source requires warnings but does not fix a numeric early-warning threshold.

## Inputs, outputs and API

| Method and path | Inputs | Output |
| --- | --- | --- |
| GET /budgets | Authenticated owner and documented period selection | Owned budgets and usage metrics |
| POST /budgets | categoryId, month, limitAmount | Created budget and usage |
| PATCH /budgets/:id | Identifier and allowlisted fields | Updated budget and usage |
| DELETE /budgets/:id | Identifier | 204 |

## Data, frontend and backend

- **PostgreSQL.** Own `budgets`, with UUID, owner, same-owner expense category, first-day-of-month date, positive `NUMERIC(14,2)` limit and audit timestamps. Enforce uniqueness on owner/category/month. Read `transactions` and `categories`.
- **React.** Budget form, usage ring, monthly bar chart, clear warning labels and accessible chart summaries. Use the shared location/period controls where applicable.
- **Express.** Budget controller and service own limit validation and aggregate calculation. Compute spent by category and month, remaining as limit minus spent, and usage as spent divided by limit. Retain server-side exact money arithmetic and reuse this output in Dashboard.

## Dependencies, boundary and security

Requires Modules 01–03. Modules 07 and 08 consume derived usage. Budget writes touch limits only. Enforce owner/category/type matching, positive decimal inputs, valid months and conflict checks for duplicate budgets. Budget deletion never mutates the ledger.

**Acceptance.** Trace PDF T06. INR 3,000 spent against INR 5,000 is 60 percent used. Verify recalculation after expense edits, duplicate-limit conflict, rejection of income categories and isolation of warning data.

## User and calculation workflow

1. Select a month and an active expense category.
2. Enter a positive decimal limit and save. A duplicate for the same owner, category and month conflicts.
3. List budgets and compute spent from exact amounts of matching EXPENSE rows in the selected calendar month.
4. Display remaining and usage while retaining the original limit. Edits or deletions to the ledger affect the next read.
5. When used for notification, provide a warning condition to Module 08. Notification storage and read state remain downstream.

| Metric | Rule |
| --- | --- |
| Spent | Sum matching owned expenses within the calendar month |
| Remaining | Limit − Spent |
| Usage | Spent / Limit × 100 |
| Overspent | Spent exceeds limit; remaining is negative and usage exceeds 100% |

A budget is a reporting limit. A warning does not prohibit ordinary expense posting. Reservation rules remain with [Savings](MODULE_05.md).
Use a half-open calendar month internally when aggregating. Keep exact monetary values as decimal strings. Presentation may round percentages without changing source amounts.

## API and storage details

| Operation | Success | Expected rejection |
| --- | --- | --- |
| List, with supported month filter | 200 with usage and monthly summary | 400 invalid month, 401 invalid session |
| Set or edit limit | 201 / 200 including computed usage | 400 invalid amount/month/type, 404 unowned resource, 409 duplicate |
| Delete limit | 204 | 404 unavailable, 403 invalid CSRF where applicable |

| Field or constraint | Meaning |
| --- | --- |
| id and user_id | UUID budget and owner keys |
| category_id | Owned expense category |
| month | DATE stored as first day; API uses YYYY-MM |
| limit_amount | Positive NUMERIC(14,2) |
| user_id, category_id, month | Unique budget identity |
| created_at, updated_at | UTC audits |

Current schema enforces the expense direction in its composite category relationship. Read-only projections do not persist spent, remaining or usage values.
Use indexed owner/category/date ledger access; batch budget usage instead of querying each row separately.
Handle deleted and archived categories according to their owners' reference rules. Existing limits remain readable against historical labels.

## Components and security

- Build a reusable budget form, period picker, monthly bar chart and usage display. Display a textual usage value and provide keyboard-accessible controls.
- Show a negative remainder and over-limit percentage plainly. A clipped visual bar should preserve the full accessible value.
- Handle empty months and zero spending visibly. Disable repeat clicks while a write is pending, with field-level feedback on conflict.
- Keep controllers thin and period normalization, category validation and usage aggregation in budget services.
- Derive owner identity from the session and verify referenced categories before insertion. Apply the shared validation, CSRF, origin and safe logging policies.
- [Transaction Ledger](MODULE_03.md) provides expenses. [Dashboard & Financial Analytics](MODULE_07.md) consumes usage. [Notifications](MODULE_08.md) consumes warning inputs.

## Verification and Definition of Done

| Check | Required observable result |
| --- | --- |
| T06 | INR 3,000 against INR 5,000 yields INR 2,000 remaining and 60% usage. |
| No expense / overspent | Zero spending yields 0%; spending above the cap yields negative remainder and usage above 100%. |
| Date and category boundaries | Adjacent-month and different-category entries do not affect the chosen budget. |
| Mutation effects | Expense edit, delete or payment reversal immediately reconciles on budget read. |
| Duplicate and ownership | Concurrent identical budget creation produces one row. Account B cannot alter Account A's limit. |
| UI and integration | Chart and textual values agree, keyboard controls work, warning owner sees only their own events. |

- The existing application indicates the limit is reached when remaining is zero or below. The additional early-warning threshold, event crossing policy and notification cadence need confirmation.
- Done requires persisted limit management, verified exact usage, accessible states, indexed aggregation and the shared [Definition of Done](../DEFINITION_OF_DONE.md).
