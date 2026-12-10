# Module 06 — Bill Management & Subscription Management

**Purpose and ownership.** Track upcoming commitments and orchestrate recorded payments. Source features are **Bill Management (FR-10)** and **Subscription Management (FR-11)**. See PDF pp. 14–15, 25–26, 29, 31, 33, 36–37 and 45.

## Functionality and submodules

- **Bills.** List, create, edit and delete bills as allowed. Show upcoming, overdue and paid states derived from due date and linked payment. Mark paid by atomically creating one linked expense through Module 03. Reverse payment by removing that expense and deriving the new status. Require reversal before deleting a paid bill.
- **Subscriptions.** List, add, edit, pause, cancel and track monthly or yearly renewals. Retain referenced subscriptions through archive behavior. Record a charge for an occurrence by creating its bill and invoking the same bill payment path within one transaction. Supply renewal events to Module 08.
- **Consistency.** Unpaid commitments carry no ledger expense. Successful pay, reversal and charge actions update ledger-backed budget, savings and reporting reads. Each bill has at most one payment and each subscription occurrence at most one bill.

## Inputs, outputs and API

| Method and path | Inputs | Output |
| --- | --- | --- |
| GET /bills | Authenticated owner | Bills and derived status |
| POST /bills; PATCH /bills/:id | title, amount, dueDate, categoryId; identifier for update | Bill |
| DELETE /bills/:id | Identifier for unpaid bill | 204 |
| POST /bills/:id/pay | Identifier, occurredOn | Bill and payment state |
| POST /bills/:id/reverse | Identifier | Bill and reversed payment state |
| GET /subscriptions | Authenticated owner | Schedules and lifecycle state |
| POST /subscriptions; PATCH /subscriptions/:id | serviceName, amount, cycle, nextRenewal, categoryId, status; identifier for update | Subscription |
| POST /subscriptions/:id/record-charge | Identifier, occurrenceDate, occurredOn | Linked bill and expense |
| DELETE /subscriptions/:id | Identifier | 204 with referenced history retained |

## Data, frontend and backend

- **PostgreSQL.** Own `bills` and `subscriptions`, both owner-scoped with audit timestamps. Bills include title (100), positive `NUMERIC(14,2)` amount, due date, expense category and optional subscription and occurrence links. Enforce uniqueness on subscription/occurrence and index owner/due date. Subscriptions include service name (100), positive `NUMERIC(14,2)` amount, MONTHLY/YEARLY cycle, next renewal date, expense category and ACTIVE/PAUSED/CANCELLED status. Coordinate the unique nullable bill link in Module 03.
- **React.** Bill table, status badges and pay/reverse confirmations, plus subscription table and renewal controls.
- **Express.** Separate bill and subscription services. Subscription recording delegates to the bill service, which uses the ledger and reservations contract. Handle due dates in the user's timezone. Preserve purchase history and reject duplicate or out-of-order operations within the approved lifecycle.

## Dependencies, boundary and security

Requires Modules 01–03 and 05. Module 08 consumes due and renewal events. Use same-owner relationships, locks and uniqueness for concurrent writes, and verify positive amounts, dates, expense categories and supported cycles. Generation and delivery of reminders belong to Module 08. External payment processing and bank connectivity are outside the proposal. Exact renewal rollover and archive lifecycle details require confirmation.

**Acceptance.** Trace PDF T08–T10. Repeated pay and renewal charge attempts create one expense, reversal removes it and resets status, and failed writes leave bill and ledger state consistent.

## Payment and renewal workflows

1. Create a bill using an owned expense category, valid due date and positive amount.
2. Evaluate status from payment presence and user's calendar date. Show overdue only when the unpaid obligation has passed its due date.
3. On Pay, lock the affected records, check bill and owner, create one linked EXPENSE and commit the bill/payment operation atomically.
4. On Reverse, validate the linked expense and financial invariants, remove the posting and derive the updated unpaid status.
5. Create and maintain a recurring commitment with cycle, next renewal and lifecycle state.
6. On Record charge, identify the exact subscription occurrence, create the associated bill and invoke the same Pay workflow inside the same transaction.
7. Expose due and renewal facts to reminders. The inbox and event persistence remain outside this module.

## API status and edge cases

| Case | Expected output |
| --- | --- |
| Read or edit record | 200 and owned projection |
| Create bill or subscription | 201 and created record |
| Pay/reverse action | Bill/payment state with documented action status, typically 200 |
| Record charge | Linked bill and expense; confirm 200 versus 201 in final action contract |
| Delete eligible record | 204 |
| Unsupported date, direction, cycle, state or amount | 400 |
| Unowned bill, subscription or category | 404 |
| Duplicate payment, charge or prohibited lifecycle transition | 409 and unchanged state |

Reject deletion of a paid bill until it has been reversed. Do not remove a referenced subscription in a way that loses occurrence history.
An overdue calculation must not persist a competing status field. Derive readiness and overdue state with the configured timezone.
Use decimal strings and an explicit occurrence date. Do not infer a month-end or leap-day rollover rule from language date arithmetics.

## Schema and consistency requirements

| Storage | Fields, keys and indexes |
| --- | --- |
| bills | UUID PK, owner, title up to 100, positive NUMERIC(14,2), due date, expense category, optional subscription and occurrence date, audits |
| subscriptions | UUID PK, owner, name up to 100, positive NUMERIC(14,2), cycle, next renewal, expense category, lifecycle state, audits |
| Unique occurrence | subscription_id plus occurrence_date |
| Unique payment | nullable transactions.bill_id unique across linked ledger entries |
| Due lookup | owner and due date index |

Use same-owner references for category, subscription and payment relationships. Preserve link integrity during migration and failure recovery.
Concurrent pay and record-charge operations take locks in a stable order. Database constraints provide a second line of duplicate prevention.
Use the same transaction context for payment and ledger mutation and invoke the [reservation invariant](MODULE_05.md). Return no committed expense if creating or updating its commitment fails.

## Frontend and component boundaries

- Use readable bill and subscription tables, responsive scrolling, due and renewal labels and semantic status badges.
- Confirm payments, reversals and deletion. Keep keyboard focus within the confirmation interaction and restore it afterward.
- Show processing states and prevent repeated submits. Show conflict recovery after a duplicate (for example, refresh the already-recorded state).
- Keep bill and subscription services separate. The subscription service delegates payment to the bill service, which delegates ledger operations to [Transaction Ledger](MODULE_03.md).
- Validate mutable fields, enforce ownership for both sides of each relation, use parameterized queries and honor CSRF, rate and privacy policies.
- [Budget Management](MODULE_04.md) and [Reporting](MODULE_07.md) read the expense once. [Notifications & Reminders](MODULE_08.md) receives source events.

## Verification and Definition of Done

| Check | Required observable result |
| --- | --- |
| T08 | Repeated or concurrent bill pay creates one expense and rejects duplicate payment. |
| T09 | Reverse removes the expense and returns the bill to derived unpaid status. |
| T10 | Two recordings of one occurrence yield one bill and one expense. |
| Atomic failure | Injected failure during posting leaves neither a half-recorded bill nor an orphan expense. |
| Authorization | Second account cannot view, pay, reverse or record another user's bill/occurrence. |
| Calendar and UI | Approved boundary rules and status labels agree at midnight, and confirmations work by keyboard. |

- Confirm renewal rollover, occurrence eligibility after pause/cancellation, archive lifecycle and action status codes before implementing those cases.
- Done requires transactional payment/reversal, verified recurring uniqueness and downstream reconciliation, plus the shared [Definition of Done](../DEFINITION_OF_DONE.md).
