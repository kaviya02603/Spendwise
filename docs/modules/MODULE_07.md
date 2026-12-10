# Module 07 — Dashboard & Financial Analytics

**Purpose and ownership.** Present read-only financial summaries and explain trends using authoritative data. Source features are **Dashboard (FR-02)** and **Financial Analytics (FR-12)**. See PDF pp. 6, 16, 21–22, 33, 35, 37, 39–40 and 42.

## Functionality and submodules

- **Dashboard.** Show selected-month income, expense, savings, spending trend and budget usage, plus ledger balance through the reporting date. Display summary cards, a trend chart, a budget ring and shortcuts for income, expenses and budgets. An early shell may be built with identity. Full dashboard depends on the financial sources.
- **Financial Analytics.** Show monthly income-versus-expense and savings trends, category share, and deterministic insights for a bounded date range. Compare periods when a prior value exists. Handle zero denominators and empty data.
- **Shared reporting.** Reuse ledger, budget and savings aggregates from their owners in both views. Reflect edits, deletes and bill reversal in subsequent reads. Derive balance from INCOME minus EXPENSE. Use privacy masking from Module 01 in cards and chart labels/tooltips.

## Inputs, outputs and API

| Method and path | Inputs | Output |
| --- | --- | --- |
| GET /dashboard | month in YYYY-MM | Owned totals, trend and budget usage, with zero values for empty data |
| GET /analytics | from and to in YYYY-MM-DD | Owned chart series, category totals and rule-based insights |

## Data, frontend and backend

- **PostgreSQL.** Read `transactions`, `categories`, `budgets` and `savings` through their owners' projections. No persistent dashboard totals or duplicated reporting ledger. Use exact sums and indexes from the source tables.
- **React.** Dashboard summary cards, line chart, budget ring and quick actions. Analytics tabs, accessible chart summaries, keyboard alternatives, interactive tooltips and insight cards. Show accurate empty and loading states.
- **Express.** Dashboard and analytics aggregation services use shared date/decimal helpers. Scope all aggregates and projections by verified identity. Keep report date windows and calendar behavior consistent across features.

## Dependencies, boundary and security

Requires Modules 01 and 03–05. Integration scenarios with Module 06 verify recorded payments appear once and reversals propagate. Reporting reads ledger results and cannot edit finance records. Bound month/range inputs, avoid leaking report data in caches and logs, and enforce privacy mode in the UI while preserving server authorization. Analytics remains rule-based. AI insights are future scope.

**Acceptance.** Reconcile ledger totals, budget use, savings and category share across screens. Verify zero/missing periods, account isolation, keyboard alternatives and the PDF's proposed Dashboard/list performance target.

## Reporting workflows and calculation rules

1. An authenticated owner opens Dashboard and selects the month.
2. The server validates the period and derives owned income, spending, balance, savings, trends and budget usage.
3. Dashboard quick actions open the owning forms for adding income, expense or budget.
4. In Analytics, the owner picks a supported date range, switches tabs and reviews category shares, comparative trends and deterministic insights.
5. A later report reflects authoritative writes, deletes and reversals. Empty periods return zero or empty series as appropriate.
6. Apply saved privacy mode to all visible money, including labels, summaries and tooltip content.

| Metric | Rule |
| --- | --- |
| Ledger balance at cutoff | Income − Expenses through reporting date |
| Income and expense in view | Sum each respective type in the selected period |
| Savings | Allocations minus withdrawals at the stated period/cutoff |
| Category share | Matching category expense divided by applicable expense total |
| Budget utilization | Module 04's authoritative spent/limit result |
| Period comparison | Compare like windows when a valid nonzero prior denominator exists |

Identify the applicable period and timezone consistently. Distinguish selected-month activity from a cumulative balance through the reporting cutoff.
A savings movement does not add an expense and a goal allocation does not create separate savings. A paid bill affects reports through its linked expense only.

## API and data projections

| Endpoint | Success | Error or edge case |
| --- | --- | --- |
| GET /dashboard?month=YYYY-MM | 200 with totals, trend and budget usage | 400 invalid month, 401 invalid session; empty values are zero |
| GET /analytics?from=…&to=… | 200 with series, category totals and insights | 400 invalid, reversed or unsupported range, 401 invalid session |

Keep payloads in the standardized data envelope and return decimal strings under shared money rules. Scope all aggregates to one verified owner.
Use indexed reads from transactions, categories, budgets and savings. This module creates no persistent report totals or extra ledger tables.
Use one shared query/aggregation strategy or equivalent consistent snapshot for source data read together. Avoid N+1 queries and unbounded analytics windows.
Never infer a meaningful percentage from a zero denominator. Ensure chronologically ordered series and documented missing-period handling.

## Frontend, backend and trust boundaries

- Use compact KPI cards, spending-trend chart, budget utilization ring and quick actions matching the PDF visual language.
- Provide tabs, explicit date inputs, keyboard-operable summaries, focus styles, labelled chart data and an accessible text/table alternative.
- Use the existing chart-tool approach within the approved architecture and respect reduced-motion settings. Keep privacy masking in both chart and textual presentations.
- Report loading and errors without showing fabricated totals. Distinguish empty data from failed data retrieval.
- The backend owns authoritative composition, exact arithmetic and deterministic insight rules. The browser formats derived results.
- [Ledger](MODULE_03.md), [Budgets](MODULE_04.md) and [Savings](MODULE_05.md) own financial records. [Commitments](MODULE_06.md) contributes through the ledger. [Identity](MODULE_01.md) supplies privacy and timezone preferences.
- Keep private aggregates out of shared caches and logs. Use parameterized queries and hard range validation at the boundary.

## Reporting edge cases

| Input or source event | Expected behavior |
| --- | --- |
| First month with activity | Show the current period values. Suppress percentage comparison when prior data is absent. |
| Zero spending | Show zero expense and an empty category distribution with an explanation. |
| Renamed or archived category | Preserve historical grouping by category ID and display the authorized label. |
| Budget or savings source missing | Explain the empty portion of the view and preserve available figures from the other sources. |
| Ledger adjustment near month boundary | Use the agreed owner calendar and reflect the adjustment in the correct period. |
| Private summary with masking enabled | Mask money consistently in visible totals and accessible chart labels. |

Treat dependency failures as errors rather than replacing unavailable real data with zero. Keep named metrics and their date windows visible so an account holder can reconcile them.

## Verification and Definition of Done

| Check | Required observable result |
| --- | --- |
| Reconciliation fixture | The overview's INR 10,000/3,000/2,000 scenario yields the same totals across Dashboard, Analytics and owner pages. |
| Date and denominator edges | Month/range cutoffs are documented. Empty, missing-prior and zero-denominator reports give safe outputs. |
| Payment integration | Pay changes expense once. Reversal restores report totals, without counting the commitment independently. |
| Privacy and authorization | Another account's totals are absent. Masking applies to all displayed amounts, including tooltips and charts. |
| Responsive and performance | Validate 360/768/1440 px and accessible alternatives. Measure the proposed local reporting target on 10,000 synthetic rows. |

- Confirm range caps, precise cumulative versus monthly definitions for displayed savings, and deterministic insight copy or thresholds before expanding behavior.
- Done requires reconciled reports, reproducible scoped queries, accessible charts, privacy verification and the shared [Definition of Done](../DEFINITION_OF_DONE.md).
