# Development plan

## Phase 1

Establish agent rules, project documents and reusable skills from the owner brief, repository inspection and [MVP proposal](../SpendWise_Project_Documentation.pdf). The working tree contains no application source. Confirm the scope and the decisions in [Module requirements](MODULE_REQUIREMENTS.md) before implementing affected behavior. Phase 2 begins after owner approval of the framework and plan.

## Proposed dependency order

| Order | Work | Exit evidence |
| --- | --- | --- |
| 1 | Scaffold the proposed stack, PostgreSQL migration baseline and test harness. Implement User Authentication and settings initialization. | Reproducible startup, private session and persistence, CSRF and isolation checks. |
| 2 | Category Management, shared ledger, Income Management, Expense Management and Transaction History. | Owned category constraints, canonical transaction writes, history filtering and stable paging. |
| 3 | Budget Management, Financial Goals data and Savings Management, then complete goal contribution flows. | Budget and goal totals reconcile and concurrent allocations preserve reservations. Goal and savings schemas coordinate because goals consume savings totals and savings may link goals. |
| 4 | Dashboard. | Selected-month views reconcile against budget, ledger and savings data. A shell can precede this stage. |
| 5 | Bill Management then Subscription Management. | Atomic pay, reverse and charge scenarios with one linked expense per event and no double counting. |
| 6 | Financial Analytics, Notifications & Reminders, then Profile & Settings completion. | Totals reconcile, reminders dedupe, preferences and revocation persist. |
| 7 | Regression, accessibility, performance, release verification and recovery rehearsal. | All relevant completion gates recorded and owner approval for any deployment. |

The PDF's four-day outline is a prototype estimate. This order brings the goal/savings dependency and full Dashboard acceptance into explicit sequence. Earlier shells are tracked as partial work.

For each module, read requirements and inspect current files, identify dependencies and plan a small change. Model threats, verify schema and define API contracts. Implement backend, validation and security controls, then frontend and integration. Execute tests, financial reconciliation and code/security review, update documentation and record actual status. Pause dependent work when a critical upstream gate fails. See [definition of done](DEFINITION_OF_DONE.md).

## Phase 2 progress

Stage 1 has an Express liveness endpoint and a Prisma migration for the proposed account and settings tables. The migration uses the proposed Asia/Kolkata timezone and initializes the theme to SYSTEM. Registration, login, logout, authenticated routes and UI are pending. All 14 modules remain pending. Finish the [identity-related decisions](MODULE_REQUIREMENTS.md#decisions-required-before-affected-implementation) before wiring account creation and session enforcement. The disposable database checks exercise schema integrity only. Financial reconciliation starts with the ledger and its downstream modules.
