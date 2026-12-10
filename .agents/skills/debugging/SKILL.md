---
name: debugging
description: "Diagnose a reproducible defect, build failure or unexpected behavior in SpendWise."
---

# Debugging

## Purpose and trigger

Diagnose a reproducible defect, build failure or unexpected behavior.

## Inputs and project references

Locate the following before beginning. Observed behavior, expected result, affected environment and safe diagnostic evidence.

- [TESTING](../../../docs/TESTING.md)
- [SECURITY](../../../docs/SECURITY.md)
- [CONSTRAINTS](../../../docs/CONSTRAINTS.md)

## Workflow

1. Reproduce safely.
2. Trace entry point and boundaries.
3. Narrow cause.
4. Fix the smallest responsible area.
5. Rerun checks.

## Engineering standards and security checks

Redact logs and keep protections active.

## Validation and testing

Verify the original failure and adjacent regression paths.

## Output and completion

Deliver root cause, fix and verification result. Reproduction passes or remaining blocker is specific.

## Restrictions

Avoid production mutations and speculative rewrites.
