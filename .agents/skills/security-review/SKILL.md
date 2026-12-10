---
name: security-review
description: "Perform defensive review of a module or trust boundary before completion in SpendWise."
---

# Security Review

## Purpose and trigger

Perform defensive review of a module or trust boundary before completion.

## Inputs and project references

Locate the following before beginning. Scoped diff, data flow, deployment assumptions and verification evidence.

- [SECURITY](../../../docs/SECURITY.md)
- [CONSTRAINTS](../../../docs/CONSTRAINTS.md)
- [TESTING](../../../docs/TESTING.md)

## Workflow

1. Map trust boundaries.
2. Trace access, inputs and outputs.
3. Map ASVS controls.
4. Record risk and mitigation.
5. Verify fixes defensively.

## Engineering standards and security checks

Check authorization, injection prevention, secrets, dependencies and browser protections.

## Validation and testing

Use isolated synthetic fixtures and report confirmed findings and unverified controls.

## Output and completion

Deliver prioritized findings with evidence, mitigation and release recommendation. High and critical findings resolved before release.

## Restrictions

Keep checks in scope and avoid live probing or exploit development.
