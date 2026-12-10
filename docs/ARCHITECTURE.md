# Architecture

## Repository baseline

Inspection of the working tree and Git index found one tracked artifact, [SpendWise_Project_Documentation.pdf](../SpendWise_Project_Documentation.pdf), and no prior root agent instructions. The PDF describes a proposed MVP and supplies visual references. There are no frontend or backend source files, manifests, lockfiles, database schema files, migrations, tests or CI definitions to inspect. Runtime behavior, duplication, coding consistency and code-level vulnerabilities have no implementation evidence. The proposed relational model and API were reviewed in PDF pp. 23–38.

## Proposed modular monolith

React UI → API service → Express route → authentication middleware → authorization → validation → controller → business service → repository or designated Prisma data access → PostgreSQL.

Validate route identifiers before an ownership lookup that uses them, and enforce ownership in the data query itself. Public auth routes have explicit validation and abuse controls. Controllers translate HTTP. Services own financial invariants and transaction boundaries. Reuse a single ledger for income, expenses and history plus shared aggregation for dashboard and analytics. Keep settings, reminders and payment orchestration in their own domains. The browser never connects directly to PostgreSQL.

The proposal selects React with TypeScript, Vite, React Router, Tailwind, Axios, Recharts, Framer Motion and Lucide, with JavaScript on Node.js/Express and Zod, bcrypt, JWT and Prisma over PostgreSQL. Package versions and installation await implementation and dependency review.

- `frontend/src/` holds app/router/providers/layout, pages, features, shared components, hooks, services, styles, assets and utilities as needed. Place static assets in `frontend/public/` and tests near their owners or in `frontend/tests/`.
- `backend/src/` holds configuration, routes, middleware, controllers, services, data access, validators and errors as needed. Keep app construction and server startup separate. Use `backend/prisma/` for the proposed schema, migrations and seed; keep one migration source. Place backend integration tests in `backend/tests/`.
- Keep package manifests and safe environment examples with the owning package or in a documented root layout. CI definitions belong in `.github/workflows/` once implemented.

Prefer one HTTPS origin for UI and API. Pool database connections, bound requests and lists, project required fields, avoid N+1, and measure before tuning. Use private or non-cacheable responses for financial data. Preserve a clear path to multiple stateless API instances with consistent rate limits and revocation state.
