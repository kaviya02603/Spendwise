---
name: code-review
description: "Review implementation changes before module completion or when asked in SpendWise."
---

# Code Review

## Purpose and trigger

Review implementation changes before module completion or when asked.

## Inputs and project references

Locate the following before beginning. Scoped diff, requirements, architecture and verification results.

- [CODING_STANDARDS](../../../docs/CODING_STANDARDS.md)
- [SECURITY](../../../docs/SECURITY.md)
- [DEFINITION_OF_DONE](../../../docs/DEFINITION_OF_DONE.md)

## Workflow

1. Trace changed entry points.
2. Review correctness and maintainability.
3. Check security, financial, accessibility and performance implications.
4. Report findings by priority.

## Engineering standards and security checks

Review owned queries, validation, dependency and secret exposure risks.

## Validation and testing

Inspect actual lint, build and test outcomes and flag missing evidence.

## Output and completion

Deliver actionable findings with file locations and release blockers. Findings and residual risks have explicit dispositions.

## Restrictions

Preserve unrelated changes and report only supported claims.
