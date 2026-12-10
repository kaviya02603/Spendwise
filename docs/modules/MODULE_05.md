# Module 05 — Savings Management & Financial Goals

**Purpose and ownership.** Reserve part of the ledger balance and optionally assign it to personal targets. Source features are **Savings Management (FR-08)** and **Financial Goals (FR-09)**. See PDF pp. 12–13, 26, 30, 33 and 36.

## Functionality and submodules

- **Savings movements.** List allocations and withdrawals, show trends and support deletion/reversal when safe. Check available funds before reserving and prevent negative reserved balances. Reject reversals and related ledger edits that invalidate reservations.
- **Goal lifecycle.** Create, edit and archive goals with a title, positive monetary target and optional deadline. List progress. Contributing uses the savings movement service and creates one movement. Linked histories survive archive.
- **Shared calculations.** Savings equals allocations minus withdrawals. Available balance equals ledger balance minus reserved savings. Goal progress equals net linked savings divided by target. Savings assigned to a goal are part of total savings. Reserving money does not create an expense.

## Inputs, outputs and API

| Method and path | Inputs | Output |
| --- | --- | --- |
| GET /savings | Authenticated owner | Owned movements and savings trend |
| POST /savings | goalId, direction, amount, occurredOn, note | Validated movement |
| DELETE /savings/:id | Identifier | 204 for permitted reversal |
| GET /goals | Authenticated owner | Goals and derived progress |
| POST /goals | title, targetAmount, deadline | Goal and derived progress |
| PATCH /goals/:id | Identifier and allowlisted fields | Updated goal and progress |
| DELETE /goals/:id | Identifier | 204 with preserved referenced history |

## Data, frontend and backend

- **PostgreSQL.** Own `savings` and `financial_goals`. Movements have UUID, owner, optional same-owner goal reference, ALLOCATE/WITHDRAW direction, positive `NUMERIC(14,2)`, date and optional note up to 200 characters. Goals have UUID, owner, title up to 100, positive `NUMERIC(14,2)` target, optional deadline, archive flag and audit timestamps. Keep progress derived.
- **React.** Savings card, trend and movement form, plus goal cards, progress bars and contribution dialog. Show amount errors and conflict feedback without changing displayed balances on failed writes.
- **Express.** Savings service serializes checks and movement writes, and exposes reservation verification to Modules 03 and 06. Goal service owns lifecycle and calls savings for contributions. Implement the goal table before linking movements, then finish goal and savings integration together.

## Dependencies, boundary and security

Requires Module 01 identity and Module 03 balances. Module 07 reads savings summaries. Use transactional owner locks and same-owner goal references. Validate direction, positive exact amounts, dates and optional goal IDs. Reject invalid withdrawals, duplicate submissions and reservation-breaking writes. Do not introduce a parallel ledger.

**Acceptance.** Trace PDF T07 and T15. INR 2,000 reserved including INR 500 linked to a goal yields total savings of INR 2,000 and goal contributions of INR 500. Competing allocations must preserve available balances. Verify rejection/rollback, archived history and cross-user goal denial.

## Savings and goals workflows

1. Read the owner ledger balance for the relevant date and the current reservation timeline.
2. Enter an allocation or withdrawal with amount, movement date, optional note and optional owned goal.
3. Under a common lock, confirm that the operation leaves sufficient ledger funds and a valid reservation.
4. Commit the movement once and derive updated savings, available balance and linked goal progress.
5. Create or edit goals independently of savings writes. Archive referenced goals while keeping existing movements visible.
6. Reverse an eligible movement only if the remaining savings and goal history stay valid.

| Metric | Authoritative formula |
| --- | --- |
| Ledger balance | Income − Expenses |
| Reserved savings | Allocations − Withdrawals |
| Available balance | Ledger balance − Reserved savings |
| Goal progress | Net linked savings / Target × 100 |

Use consistent date cutoffs across the ledger and reservations. A target is required to be positive, so the goal ratio has a valid denominator.
Compute per-goal net movements as a subset of total savings, including reversals and releases. Avoid creating a second contribution record.
Ordinary overspending is permitted only when it does not consume reserved money. Apply the invariant to updates and deletions in upstream ledger operations.

## API outcomes and data details

| Case | Expected result |
| --- | --- |
| Read savings or goals | 200 with owned data and derived view |
| Create movement or goal | 201 |
| Edit goal | 200, updated progress relative to the new target |
| Reverse movement or archive goal | 204 with history constraints enforced |
| Invalid amount, date, direction, note, title or target | 400 |
| Unowned goal or movement ID | 404 |
| Over-allocation, invalid reversal or conflicting replay | 409 and rollback |

Current movement creation requires a UUID Idempotency-Key. Bind replay to the authenticated owner and validated input.
The current savings interface provides an exact trend and movement projection. Changes to archive lifecycle beyond current behavior require review.

| Storage | Fields, keys and access paths |
| --- | --- |
| savings | UUID PK, owner FK, optional same-owner goal FK, direction enum, positive NUMERIC(14,2), date, optional note, audit timestamps |
| financial_goals | UUID PK, owner FK, title, positive NUMERIC(14,2) target, optional date, archive state, audits |
| savings query indexes | Existing owner/date and owner/goal indexes |
| goal relationship | Composite owner/ID key for same-owner movement references |

## Security, UX and integration

- Validate identifiers and isolate both balance calculations and related writes by authenticated account.
- Serialize concurrent allocation and ledger-affecting changes with the ledger's lock contract, then evaluate the full affected financial timeline before commit.
- Preserve audit history where the approved archive and reversal rules permit. Reject invalid backdated mutations instead of silently correcting totals.
- Render trend and card views with text equivalents. Indicate archived status and explain conflicts without losing context.
- Route contribution UI to the movement service, preselect the goal where applicable and keep the add/withdraw choice explicit.
- Reuse API state and exact monetary formatting. Do not perform authoritative reserve logic in React.
- [Transaction Ledger](MODULE_03.md) calls the invariant check for ledger changes; [Commitments](MODULE_06.md) calls it on linked payments; [Reporting](MODULE_07.md) reads summary outputs.

## Verification and Definition of Done

| Check | Required observable result |
| --- | --- |
| T07 | INR 2,000 reserved including INR 500 linked to a goal remains INR 2,000 total reserved. |
| T15 | Two allocations competing for insufficient available funds cannot both succeed. |
| Backdated or reversed movement | A change that would cause impossible historical balances fails with no partial writes. |
| Goal archive | Existing linked movements remain usable in history and reporting. |
| Isolation and retries | Foreign goal IDs fail and repeated writes using the same key never double-count. |
| Accessible UI | Keyboard users can submit, cancel and read progress, with chart text alternatives. |

- Confirm historical cutoff behavior and the full archive lifecycle, including permitted withdrawal and reversal actions on archived goals. Apply the repository's current safeguards until any changes are approved.
- Done requires repeatable financial reconciliation, transaction isolation, working goal and movement flows, verification of downstream contracts and the shared [Definition of Done](../DEFINITION_OF_DONE.md).
