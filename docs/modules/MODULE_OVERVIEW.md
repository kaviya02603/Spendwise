# SpendWise module overview

The [48-page SpendWise project proposal](../../SpendWise_Project_Documentation.pdf) describes 14 named feature specifications for a private, manually maintained INR ledger. This plan assigns each specification to one of **eight logical modules** and preserves its original ownership and contract, with owner-approved changes called out. The earlier authorization covers User Authentication, Category Management, Income Management, Expense Management, Transaction History, Budget Management, Savings Management and Financial Goals. The combined planning modules document the full proposal. Changes to the authorized implementation scope require separate approval.

## Module map and implementation order

| Order | Logical module | PDF features and purpose | Dependencies |
| --- | --- | --- | --- |
| 01 | [Identity, Profile & Application Shell](MODULE_01.md) | FR-01 User Authentication and FR-14 Profile & Settings. Own accounts, preferences and protected layout. | Database and app scaffold. Calls Module 02's seed contract during signup. |
| 02 | [Category Management](MODULE_02.md) | FR-06 Category Management. Own classification, defaults and archiving. | Module 01 identity. Build the seed schema and contract with signup. |
| 03 | [Transaction Ledger](MODULE_03.md) | FR-03 Income Management, FR-04 Expense Management and FR-05 Transaction History. Own one ledger and its three views. | Modules 01 and 02. |
| 04 | [Budget Management](MODULE_04.md) | FR-07 Budget Management. Own limits, usage and warning conditions. | Modules 01–03. |
| 05 | [Savings Management & Financial Goals](MODULE_05.md) | FR-08 Savings Management and FR-09 Financial Goals. Own reserves, allocation and progress. | Modules 01 and 03. Add goal schema before optional savings links. |
| 06 | [Bill Management & Subscription Management](MODULE_06.md) | FR-10 Bill Management and FR-11 Subscription Management. Own commitments, pay/reverse and recurring charge workflows. | Modules 01–03 and 05. Build bill payments before subscription charges. |
| 07 | [Dashboard & Financial Analytics](MODULE_07.md) | FR-02 Dashboard and FR-12 Financial Analytics. Own read-only summaries and insights. | Modules 01 and 03–05. Test integration with Module 06. |
| 08 | [Notifications & Reminders](MODULE_08.md) | FR-13 Notifications & Reminders. Own in-app refresh, inbox state and dedupe. | Modules 01, 04 and 06. |

## Architecture and integration flow

The PDF pp. 19–26 and 38 specifies a three-tier modular monolith. React and TypeScript use HTML5, CSS3, Tailwind, React Router and the proposed Axios API client. Recharts, Framer Motion and Lucide are the proposed chart, transition and icon tools. Browser requests go through the router, AuthProvider, AppLayout and feature pages to the API client. Express on Node.js applies authentication, CSRF and Zod validation ahead of thin controllers and business services. Services access PostgreSQL through Prisma queries and transactions. The browser receives JSON and has no direct database access. Keep database connections pooled and prefer a same-origin HTTPS reverse proxy.

1. A visitor registers or logs in. Signup atomically creates the account, preferences and category defaults. The signed cookie authenticates protected requests. The shell loads preferences and navigation.
2. The account holder manages categories and records income and expenses. Income, expenses and history share one ledger. Search combines owned category matches with owned ledger matches.
3. Budgets read categorized expense totals. Savings checks unreserved ledger funds and posts an allocation or withdrawal. A goal contribution uses the same movement and updates derived progress.
4. Marking a bill paid posts one linked expense in the same database transaction. A subscription occurrence creates a linked bill and uses that operation once. Reversal removes the linked expense under the same integrity rules.
5. Dashboard and analytics derive views from owned financial data. Reminders evaluate due bills, renewals and budget conditions during login or refresh, persist owned events once, and expose read and dismiss actions. The shell applies settings and presents the notification bell.
6. Profile updates persist preferences. Password changes invalidate earlier sessions. Logout revokes the current session.

Cross-module calls stay within the Express application and share a Prisma transaction when consistency spans domains. Module 03 owns the ledger and Module 05 owns reserve checks. Module 06 invokes both through their business interfaces. This integration avoids duplicate ledger or savings writes. Stage the shared seams as services become available. The PDF's four-day sequence is a prototype estimate: scaffold and auth first, ledger and budgets next, planning and commitments next, then reminders, end-to-end verification and release review.

Use PDF p. 33 as a cross-module reconciliation fixture. INR 10,000 income minus INR 3,000 expense leaves INR 7,000. Reserving INR 2,000, including INR 500 toward a goal, leaves INR 5,000 available. Recording an INR 1,000 bill payment adds one expense and reduces the ledger balance to INR 6,000.

## Shared data, API and security contracts

- Model owners and references as PostgreSQL UUIDs and require same-owner foreign keys or equivalent transactional enforcement. Normalize to 3NF, retain restrictive references, and archive or reverse where appropriate. Deliberate account deletion is outside the MVP. Use UTC audit timestamps and date-only financial values, and interpret due dates and reporting calendars in the user's timezone. Use `NUMERIC(14,2)` and decimal strings in JSON. Review PDF pp. 26–33 for field and index details.
- Use `/api/v1`. Registration and login are public and all other catalogued operations require a verified session. GET and DELETE have no request body. PATCH accepts allowlisted changes and settings PUT accepts the entire preference object. Use `data`, paginated `meta`, and sanitized `error` with code, message and optional field errors. Typical statuses are 200 and 201 for success, 204 for delete/archive, 400 for invalid requests, 401 for unauthenticated requests, 403 for CSRF rejection, 404 for missing or unowned resources, 409 for conflict, 429 for limits and 500 for unexpected errors. The PDF originally used 422 for invalid fields. The owner later confirmed 400, atomic category defaults and current-session logout.
- Use bcrypt and validated JWTs with secure cookies and CSRF/origin protections. Enforce ownership on every data operation and aggregate. Use parameterized queries, request and abuse limits, Helmet/CSP, exact allowed origins, an HTTPS production boundary, least-privilege database access, secret placeholders and sanitized request IDs. Keep credentials, descriptions and private financial data out of logs. Apply the repository's [security policy](../SECURITY.md).

## Shared UI, quality and release

The PDF pp. 21–22 calls for navy navigation, purple accents, lavender and white surfaces, compact rounded cards, restrained shadows, Inter or system sans-serif, 8px spacing increments and consistent icons. Use responsive grids, touch-friendly controls, a mobile drawer and tables that scroll within their region. Apply theme and privacy settings across screens. Provide debounced global search and accessible chart summaries. Use restrained progress and page animations that respect reduced motion, subtle hover states, visible focus, a skip link and semantic keyboard navigation. Use pending skeletons, live-region toasts, focus-managed confirmations, informative empty states, inline form validation and dashboard quick actions. The dark and mobile variants are proposed adaptations. The source treats global search, dark/system treatment, motion and advanced chart polish as work that can follow core MVP.

The PDF pp. 40–46 defines keyboard and WCAG AA targets, verification at 360/768/1440 px, persistence, atomic updates, database pool/index/pagination checks, and a proposed local target of typical list and dashboard requests below 500 ms with 10,000 records. Use unit, PostgreSQL integration, API, end-to-end, responsive and defensive security tests. Trace planned T01–T15 from the individual module acceptance sections. Test with synthetic data and two isolated accounts. Validate builds and migrations, practice backup/restore, use separate environment configuration and a lockfile-based installation, expose minimal health information, and run authorized release smoke tests. The proposal lists hosting options for evaluation, with no host selection. Developer tools in the proposal include VS Code, Codex, Git/GitHub, Postman, Figma, pgAdmin, npm, Vite and browser DevTools. Follow the repository's [deployment and recovery policy](../DEPLOYMENT.md).

## Verification ownership and decisions

| PDF acceptance tests | Owning document | Cross-module evidence |
| --- | --- | --- |
| T01, T02, T12, T13, T14 | [Identity and Shell](MODULE_01.md) | Signup seed, cookie rules, CSRF, theme and responsive shell |
| T03, T04, T05 | [Ledger](MODULE_03.md) | Isolation, exact ledger reconciliation and rejection of invalid money using approved 400 |
| T06 | [Budgets](MODULE_04.md) | Ledger expense to budget usage |
| T07, T15 | [Savings and Goals](MODULE_05.md) | Contribution accounting and serialized reservations |
| T08, T09, T10 | [Commitments](MODULE_06.md) | Linked ledger payment, reversal and recurring occurrence uniqueness |
| T11 | [Reminders](MODULE_08.md) | Refresh and deterministic dedupe |

The [Category plan](MODULE_02.md) adds seed, archive and relationship checks. The [Reporting plan](MODULE_07.md) adds reconciliation, privacy, accessible chart and latency checks. These are planned acceptance checks. Follow the [testing guidance](../TESTING.md) and [Definition of Done](../DEFINITION_OF_DONE.md) when recording actual evidence.

The modules identify decisions still requiring confirmation before the affected behavior is expanded: budget early warnings, subscription rollover and occurrence eligibility, archive lifecycle, reporting boundaries and reminder lead times, cadence and dismissal. Keep current approved behavior and present unspecified alternatives for review. The PDF technology choices remain the planning target. Observations on current routes, schema and UI identify verified source structure, with no implication that every proposed feature or tool is already in use.

## Explicitly deferred capabilities

The PDF pp. 5, 17, 42 and 47 defers mocked OAuth and account recovery, account deletion, an optional scheduled reminder worker, CSV import with preview/validation/deduplication/category mapping, consent-based bank statement integration and reconciliation, receipt OCR with manual correction, consent-reviewed AI insights, verified opt-in email reminders, a mobile app over the same API, and multi-currency with exchange-rate and reporting rules. The initial scope uses manual INR entry and in-app refresh, with no bank connection, money movement, verified bank balances, investment advice or paid API. These items are recorded for source coverage and carry no implementation commitment.
