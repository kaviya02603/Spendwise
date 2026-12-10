# Module requirements

## Source, scope and status

[SpendWise Project Documentation](../SpendWise_Project_Documentation.pdf) v1.0 is an owner-supplied proposed MVP. Its exact module names and FR-01–FR-14 appear below in source order, with design details in pp. 5–18 and contract and data detail in pp. 26–39. No separate approval record or application implementation was present at inspection. **All 14 modules are pending implementation and verification, subject to Phase 2 approval.**

The visitor can register and log in. An authenticated account holder can use the remaining operations on their own account and records. No administrator role is proposed. All paths below are relative to `/api/v1`. Each module inherits the [security requirements](SECURITY.md), [API error rules](API_STANDARDS.md), [accessibility and viewport targets](FRONTEND_RULES.md), [quality and performance targets](TESTING.md) and [completion criteria](DEFINITION_OF_DONE.md). Every write must persist after reload. Use the PDF for exact proposed fields and figures; confirm conflicts and unspecified rules below.

## FR-01 User Authentication

- **Purpose and behavior.** Protect private accounts with registration, login, logout and password visibility toggle.
- **UI.** Standalone login/register forms.
- **Backend and data.** Auth controller/service and rate limiter; users, user_settings, default categories.
- **API.** `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`.
- **Validation and security.** Validate normalized unique email, name and 12–72 UTF-8-byte passwords; hash with bcrypt; issue short-lived cookie; seed account data atomically.
- **Dependencies.** Database and category defaults.
- **Acceptance and failures.** Invalid login returns generic 401; verify reload, logout, token expiry, rate limit and CSRF.
- **Status.** Pending.

## FR-02 Dashboard

- **Purpose and behavior.** Summarize balance, monthly income, expenses, savings, budget usage and trend.
- **UI.** Cards, trend chart, budget ring and quick actions.
- **Backend and data.** Dashboard aggregation service; transactions, savings, budgets.
- **API.** `GET /dashboard?month=YYYY-MM`.
- **Validation and security.** Validate month, scope all aggregates and return zero for empty data.
- **Dependencies.** Ledger, budgets and savings.
- **Acceptance and failures.** Invalid month yields a validation error; test selected-month totals, empty data and account isolation.
- **Status.** Pending.

## FR-03 Income Management

- **Purpose and behavior.** Create, list, edit and delete income by source.
- **UI.** Income cards, form and table.
- **Backend and data.** Shared transaction controller/service; transactions reference categories.
- **API.** `GET /transactions?type=INCOME`, `POST /transactions`, `PATCH /transactions/:id`, `DELETE /transactions/:id`.
- **Validation and security.** Validate exact positive amount, date, description and owned income category; use INCOME ledger type.
- **Dependencies.** Authentication and categories.
- **Acceptance and failures.** Reject invalid amount and category mismatches; verify CRUD and downstream total changes.
- **Status.** Pending.

## FR-04 Expense Management

- **Purpose and behavior.** Create, list, edit and delete expenses and show category breakdown.
- **UI.** Expense form, donut chart and recent list.
- **Backend and data.** Shared transaction controller/service; transactions reference categories and optionally bills.
- **API.** `GET /transactions?type=EXPENSE`, `POST /transactions`, `PATCH /transactions/:id`, `DELETE /transactions/:id`.
- **Validation and security.** Validate positive amount, date and owned expense category; apply controlled reversal for linked bill expenses.
- **Dependencies.** Authentication, categories and shared ledger; bill rules for linked payments.
- **Acceptance and failures.** Reject arbitrary changes to linked payments; verify CRUD and budget recalculation.
- **Status.** Pending.

## FR-05 Transaction History

- **Purpose and behavior.** Search and filter one ledger by type, category and date; view, edit and delete items.
- **UI.** Search, filters, table and pagination.
- **Backend and data.** Shared transaction controller/service; transactions and categories.
- **API.** `GET /transactions`, `GET /transactions/:id; writes reuse Income and Expense endpoints`.
- **Validation and security.** Validate filters and bound pages to 100; stable date/id order and owner-scoped queries.
- **Dependencies.** Shared ledger and categories.
- **Acceptance and failures.** Return 404 for unowned IDs; verify paging, empty results and filter combinations.
- **Status.** Pending.

## FR-06 Category Management

- **Purpose and behavior.** Seed default categories and let owners create, rename and archive categories.
- **UI.** Category tiles and editor.
- **Backend and data.** Category controller/service; categories referenced by ledger, budgets, bills and subscriptions.
- **API.** `GET /categories`, `POST /categories`, `PATCH /categories/:id`, `DELETE /categories/:id`.
- **Validation and security.** Validate name, INCOME/EXPENSE type and allowlisted icon; enforce unique name per owner/type; keep archived history.
- **Dependencies.** Authentication and approved default list.
- **Acceptance and failures.** Reject duplicates with 409; verify seeded defaults, archive and historical reads.
- **Status.** Pending.

## FR-07 Budget Management

- **Purpose and behavior.** Set monthly category limits and view derived usage and warnings.
- **UI.** Budget form, ring and bar chart.
- **Backend and data.** Budget controller/service; budgets, categories and transaction aggregates.
- **API.** `GET /budgets`, `POST /budgets`, `PATCH /budgets/:id`, `DELETE /budgets/:id`.
- **Validation and security.** Validate positive exact limit, month and owned expense category; one budget per owner/category/month.
- **Dependencies.** Categories and ledger.
- **Acceptance and failures.** Reject duplicates with 409; verify edits and usage reconciliation after expenses change.
- **Status.** Pending.

## FR-08 Savings Management

- **Purpose and behavior.** Allocate or withdraw funds and display movement history and trends.
- **UI.** Savings card, trend and movement form.
- **Backend and data.** Atomic savings service; savings, transactions, optional financial_goals reference.
- **API.** `GET /savings`, `POST /savings`, `DELETE /savings/:id`.
- **Validation and security.** Validate direction, date, positive amount and owned goal; serialize checks for reserved and available funds; reject invalid reversals.
- **Dependencies.** Ledger and goals schema.
- **Acceptance and failures.** Verify no double counting, invalid reversals and concurrent requests that exceed available funds.
- **Status.** Pending.

## FR-09 Financial Goals

- **Purpose and behavior.** Create, edit and archive goals and allocate savings to track progress.
- **UI.** Goal cards, progress bars and contribution dialog.
- **Backend and data.** Goal controller/service reusing savings service; financial_goals referenced by savings.
- **API.** `GET /goals`, `POST /goals`, `PATCH /goals/:id`, `DELETE /goals/:id`.
- **Validation and security.** Validate title, positive target and optional deadline; derive progress from net linked movements and archive referenced goals.
- **Dependencies.** Authentication and savings integration.
- **Acceptance and failures.** Verify a contribution counts once, retained history after archive and ownership on contribution.
- **Status.** Pending.

## FR-10 Bill Management

- **Purpose and behavior.** Track due/overdue bills, record paid status and reverse payment.
- **UI.** Bill table, status and confirmation.
- **Backend and data.** Bill controller/service; bills, owned expense categories and at most one linked payment transaction.
- **API.** `GET /bills`, `POST /bills`, `PATCH /bills/:id`, `DELETE /bills/:id`, `POST /bills/:id/pay`, `POST /bills/:id/reverse`.
- **Validation and security.** Validate title, positive amount, due date and owned expense category; create one expense atomically; reverse using domain rules; require reversal before paid-bill deletion.
- **Dependencies.** Categories, ledger and savings invariants.
- **Acceptance and failures.** Verify duplicate pay conflicts with one expense, paid delete is rejected and reversal reconciles totals.
- **Status.** Pending.

## FR-11 Subscription Management

- **Purpose and behavior.** Track monthly/yearly commitments, pause, cancel and record a charge.
- **UI.** Subscription table and renewal controls.
- **Backend and data.** Subscription controller/service reusing bill payment; subscriptions, bills, notifications.
- **API.** `GET /subscriptions`, `POST /subscriptions`, `PATCH /subscriptions/:id`, `DELETE /subscriptions/:id`, `POST /subscriptions/:id/record-charge`.
- **Validation and security.** Validate price, cycle, status, dates and owned category; enforce unique occurrence, retain referenced history.
- **Dependencies.** Bill Management; reminder integration.
- **Acceptance and failures.** Verify duplicate and concurrent charges create one bill and one expense; verify schedule and archive behavior after decisions are approved.
- **Status.** Pending.

## FR-12 Financial Analytics

- **Purpose and behavior.** Show trends, category share, income versus expenses and savings with rule-based insights.
- **UI.** Tabs, accessible charts and insight cards.
- **Backend and data.** Analytics service sharing aggregate logic; transactions, categories and savings.
- **API.** `GET /analytics?from=YYYY-MM-DD&to=YYYY-MM-DD`.
- **Validation and security.** Validate and bound date range; scope queries and skip unsafe ratios or missing prior-period comparisons.
- **Dependencies.** Ledger, savings and shared reporting.
- **Acceptance and failures.** Verify invalid ranges, empty data, zero denominators and reconciliation with Dashboard.
- **Status.** Pending.

## FR-13 Notifications & Reminders

- **Purpose and behavior.** Show due bills, renewals and budget warnings; refresh, read and dismiss in app.
- **UI.** Bell badge, list and empty state.
- **Backend and data.** Reminder controller/service; notifications, user_settings, bills, subscriptions and budgets.
- **API.** `GET /notifications`, `PATCH /notifications/:id`, `POST /notifications/refresh`.
- **Validation and security.** Allowlist read/dismiss updates; enforce ownership, preferences and deterministic dedupe keys; generate on login and refresh.
- **Dependencies.** Budgets, bills, subscriptions and settings preference storage.
- **Acceptance and failures.** Verify repeated and concurrent refreshes dedupe events, dismissed behavior and account isolation.
- **Status.** Pending.

## FR-14 Profile & Settings

- **Purpose and behavior.** Edit name, change password and persist theme, privacy and reminder preferences.
- **UI.** Settings tabs and accessible toggles.
- **Backend and data.** Profile/settings services; users and one-to-one user_settings.
- **API.** `GET /profile`, `PATCH /profile`, `PUT /settings`, `POST /profile/password`.
- **Validation and security.** Validate full preference payload for PUT; keep email read-only; verify current password and revoke old sessions on change.
- **Dependencies.** Authentication and settings row.
- **Acceptance and failures.** Verify preference persistence, invalid credentials, privacy masking and old-token rejection.
- **Status.** Pending.

## Decisions required before affected implementation

- Confirm the proposed 14 modules, the framework and plan. Confirm that password recovery, OAuth and refresh tokens remain deferred and agree the logout revocation model and per-session versus account-wide behavior.
- Resolve invalid field status 400 versus 422. Confirm precise list schemas, date limits and query fields, including how the transaction pagination cap maps to the request contract.
- Specify the seeded category catalogue, archive behavior and allowed icon keys. Confirm whether category and transaction types may change when referenced.
- Define reporting window edges, rounding, budget thresholds, savings invariants for backdated edits, and any deletion/reversal audit and retention rules.
- Define idempotency inputs and replay semantics, renewal month-end and leap-day handling, subscription pause/cancel lifecycle and reminder lead times, refresh cadence and dismissal behavior.
- Confirm exact preference fields and scope for additional UI behaviors, including search, dark/system theme, mobile variants and motion. Confirm deployment target, recovery objectives and retention before release.

The proposal defers password recovery, OAuth, account deletion, reliable background/email delivery, CSV import, OCR, banking, AI, mobile apps and multi-currency. Follow [scope constraints](CONSTRAINTS.md) for changes.
