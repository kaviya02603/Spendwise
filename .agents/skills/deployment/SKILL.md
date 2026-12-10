---
name: deployment
description: "Prepare or execute authorized release, migration, rollback or restore work in SpendWise."
---

# Deployment

## Purpose and trigger

Prepare or execute authorized release, migration, rollback or restore work.

## Inputs and project references

Locate the following before beginning. Target environment, artifact, access approval, backup and recovery plan.

- [DEPLOYMENT](../../../docs/DEPLOYMENT.md)
- [DATABASE_RULES](../../../docs/DATABASE_RULES.md)
- [SECURITY](../../../docs/SECURITY.md)

## Workflow

1. Verify readiness.
2. Confirm backup and recovery.
3. Rehearse on isolated staging.
4. Execute only authorized operations.
5. Verify smoke checks.

## Engineering standards and security checks

Use least privilege, HTTPS and redacted deployment logs.

## Validation and testing

Check artifacts, migration compatibility, restore and private smoke flows.

## Output and completion

Deliver runbook or authorized release record and verification evidence. Recovery path and release outcome are documented.

## Restrictions

Require explicit deployment approval and keep production fixtures out.
