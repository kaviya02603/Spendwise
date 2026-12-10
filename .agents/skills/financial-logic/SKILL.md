---
name: financial-logic
description: "Implement or verify money, reporting, savings, budget or payment rules in SpendWise."
---

# Financial Logic

## Purpose and trigger

Implement or verify money, reporting, savings, budget or payment rules.

## Inputs and project references

Locate the following before beginning. Approved formulas, date rules, invariants and worked examples.

- [DATABASE_RULES](../../../docs/DATABASE_RULES.md)
- [MODULE_REQUIREMENTS](../../../docs/MODULE_REQUIREMENTS.md)
- [TESTING](../../../docs/TESTING.md)

## Workflow

1. Trace canonical records.
2. Define exact decimal and date boundaries.
3. Implement atomic updates and deterministic totals.
4. Reconcile examples.

## Engineering standards and security checks

Enforce ownership, concurrency limits, dedupe and controlled reversal.

## Validation and testing

Test precision, period edges, edits, deletes, duplicate requests and competing writes.

## Output and completion

Deliver calculation or mutation with reconciliation evidence. Every total reconciles and concurrency preserves invariants.

## Restrictions

Avoid floating-point authoritative math and unapproved financial rules.
