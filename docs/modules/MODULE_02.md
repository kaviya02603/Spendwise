# Module 02 — Category Management

**Purpose and ownership.** Supply the owned classification catalogue for financial records. Source feature is **Category Management (FR-06)**. See PDF pp. 10, 22, 26, 28, 33 and 36.

## Functionality and submodules

- **Default catalogue.** Seed the approved income and expense categories once per account as part of Module 01's signup transaction. Income defaults are Salary, Freelancing, Business, Investment Income and Other Income. Expense defaults are Food, Transportation, Shopping, Education, Healthcare, Entertainment, Bills and Utilities, Rent, Groceries and Other Expenses. These names were confirmed by the owner after the PDF.
- **Catalogue maintenance.** List, create, rename, assign an allowlisted icon and archive categories. Archived categories stay on historical records and are unavailable for new selections. Supply owned category matches to the shared search UI.
- **Classification contract.** Offer owned category lookups and matching INCOME/EXPENSE validation to Ledger, Budgets, Bills and Subscriptions. This module owns classification, while consumers own their records and use the existing category identifier.

## Inputs, outputs and API

| Method and path | Inputs | Output |
| --- | --- | --- |
| GET /categories | Authenticated owner | Category list |
| POST /categories | name, type, icon | Created category |
| PATCH /categories/:id | Identifier and allowlisted category changes | Updated category |
| DELETE /categories/:id | Identifier | 204 with an archived category |

## Data, frontend and backend

- **PostgreSQL.** Own `categories`, with UUID and owner, name up to 80 characters, INCOME/EXPENSE enum, optional icon up to 40 characters, archive flag default false and audit timestamps. Enforce uniqueness on owner/type/name. Preserve category references and same-owner integrity across dependent tables.
- **React.** Category tiles, icons, editor, live validation, add action and archive confirmation. Keep tiles keyboard-accessible and archived labels legible in historical views.
- **Express.** Category controller, CRUD/read service, seed data and dependency checks. Constrain catalogue queries to the verified owner. Reject duplicates as conflicts and unknown/unowned IDs as unavailable. Use an allowlist for icons.

## Dependencies, boundary and security

Depends on Module 01 identity, with seed data provisioned jointly at signup. Modules 03, 04 and 06 depend on category validation. Global search uses this module for category matches and Module 03 for transaction matches. Never cascade an archive into transaction, budget or payment deletion. Treat category type changes on referenced records as a decision requiring confirmation.

**Acceptance.** Verify complete one-time seeding, duplicate rejection, cross-user write denial, rename/archives, and historical references remaining intact.

## User workflows and catalogue rules

1. Registration passes the new account ID to the default-catalogue seed inside the signup transaction.
2. The authenticated owner opens the category tiles and picks an income or expense type.
3. Creating a category validates its normalized name and optional supported icon before insertion.
4. Renaming changes the category label and preserves its ID and references.
5. Archiving removes it from active selectors. Existing transaction and budget views retain their linked label.
6. A consumer creating a ledger entry, budget, bill or subscription checks owner, type and active status.
7. Global search displays only owned category matches through the shared shell's search flow.

## Contract and failure details

| Operation | Success | Expected rejection |
| --- | --- | --- |
| List categories | 200 with active owned rows | 400 invalid filter, 401 invalid session |
| Create category | 201 with safe projection | 400 invalid label/type/icon, 409 duplicate |
| Rename or update icon | 200 with updated projection | 400 unsupported field, 404 missing or unowned, 409 duplicate |
| Archive | 204 | 404 unavailable, 403 failed CSRF where applicable |

Writes accept only supported fields. A caller-supplied owner is rejected. IDs and audit fields remain server-managed.
GET accepts optional `type` (INCOME or EXPENSE) and `q` (up to 80 characters after trimming). Search matches literal, case-insensitive substrings of active category names for the signed-in account. The shell category search opens this result view. PATCH allows name and icon only.
Archived record visibility is context-dependent. Active selectors hide archived rows and authorized historical relations still display their label.

## Data contract

| Field or key | Constraint and role |
| --- | --- |
| id, user_id | UUID PK and restrictive owner FK |
| name | Required label, up to 80 characters |
| type | INCOME or EXPENSE |
| icon | Optional allowlisted label, up to 40 characters |
| archived | Boolean default false |
| created_at, updated_at | UTC audit timestamps |
| owner/type/name | Unique within account and direction |
| owner/id/type | Composite lookup key for owner- and type-consistent consumers |

The current database also uses case-insensitive name uniqueness within owner/type. Seed logic participates in the registration transaction.
Keep category archive compatible with restrictive relations and serialize competing dependent writes or verify their active state atomically.
Category types provide meaning to the ledger and budget relation constraints. A user cannot classify a record with another account's category even if the foreign ID exists.

## UI, implementation and integration

- Use labelled category tiles and a small editor with type and icon controls. Render icons from a fixed mapping and user text as text.
- Announce validation and write failures, display a usable empty-state add action and restore focus after archive confirmation.
- Let the API enforce ownership and type independently of visible selectors. Do not load other users' choices to filter client-side.
- Reuse the category validation path and transaction context instead of recreating checks in each consumer.
- List only the fields required for selection and display. Use scoped indexed lookups for IDs and uniqueness checks.
- Preserve the approved default names, including Other Income and Other Expenses, as distinct labels.
- Ownership is shared with [Identity](MODULE_01.md) through verified identity. [Ledger](MODULE_03.md), [Budgets](MODULE_04.md) and [Commitments](MODULE_06.md) consume classification.

## Verification and Definition of Done

| Check | Required observable result |
| --- | --- |
| Seed catalogue | Signup creates all 15 defaults once with the correct direction. A failed signup creates none. |
| Duplicate race | Competing equivalent names for one owner/type produce one row and one conflict. Another account can use the same name. |
| Archive and history | Archived category leaves active selectors, remains on historical rows and cannot classify a new record. |
| Authorization | A second account cannot list, rename, archive or reference the first account's category. |
| Input and UI | Unsupported icon or direction returns 400. Keyboard users can operate the editor and understand feedback. |

- Confirm archive visibility and restoration expectations beyond active lists and historical links. Keep referenced type changes and icon vocabulary changes under review.
- Done requires verified seed, create/list/rename/archive flows, relational constraints, tests across dependent features and the shared [Definition of Done](../DEFINITION_OF_DONE.md).
