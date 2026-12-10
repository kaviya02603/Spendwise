---
name: database-development
description: "Design, change or review PostgreSQL schema, queries or migrations in SpendWise."
---

# Database Development

## Purpose and trigger

Design, change or review PostgreSQL schema, queries or migrations.

## Inputs and project references

Locate the following before beginning. Approved fields, relationships, query patterns and migration history.

- [DATABASE_RULES](../../../docs/DATABASE_RULES.md)
- [SECURITY](../../../docs/SECURITY.md)
- [DEPLOYMENT](../../../docs/DEPLOYMENT.md)

## Workflow

1. Map ownership and constraints.
2. Review generated SQL.
3. Validate clean and upgrade paths.
4. Inspect indexes and recovery.

## Engineering standards and security checks

Parameterize values, enforce same-owner relations and use least privilege.

## Validation and testing

Test constraints, migration and recovery on isolated PostgreSQL with synthetic data.

## Output and completion

Deliver migration or query change and recovery evidence. Integrity and compatibility hold across supported data.

## Restrictions

Require authorization for destructive changes.
