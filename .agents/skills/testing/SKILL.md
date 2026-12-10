---
name: testing
description: "Design or run verification for a change or module in SpendWise."
---

# Testing

## Purpose and trigger

Design or run verification for a change or module.

## Inputs and project references

Locate the following before beginning. Acceptance criteria, diff, scripts, fixtures and isolated environment.

- [TESTING](../../../docs/TESTING.md)
- [DEFINITION_OF_DONE](../../../docs/DEFINITION_OF_DONE.md)
- [SECURITY](../../../docs/SECURITY.md)

## Workflow

1. Map requirements to tests.
2. Prefer existing runner.
3. Cover failure and integration.
4. Run and record actual results.

## Engineering standards and security checks

Use synthetic fixtures, isolate accounts and redact logs.

## Validation and testing

Run relevant unit, integration, UI and security checks and record skipped or blocked cases.

## Output and completion

Deliver commands, results and coverage gaps. Evidence supports each claimed result.

## Restrictions

Never run tests against production data.
