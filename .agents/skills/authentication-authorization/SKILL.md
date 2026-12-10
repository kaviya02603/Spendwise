---
name: authentication-authorization
description: "Change sessions, login, credentials, permissions or ownership checks in SpendWise."
---

# Authentication Authorization

## Purpose and trigger

Change sessions, login, credentials, permissions or ownership checks.

## Inputs and project references

Locate the following before beginning. Approved identity, session and permission model plus affected routes.

- [SECURITY](../../../docs/SECURITY.md)
- [API_STANDARDS](../../../docs/API_STANDARDS.md)
- [TESTING](../../../docs/TESTING.md)

## Workflow

1. Map actors and trust boundaries.
2. Enforce verified identity and CSRF.
3. Scope owned records.
4. Implement revocation and failure mapping.

## Engineering standards and security checks

Deny by default, validate token claims and redact credentials.

## Validation and testing

Verify expired and revoked tokens, CSRF, brute-force controls, cross-account isolation and password changes.

## Output and completion

Deliver control changes and access verification evidence. Allowed, unauthenticated, revoked and wrong-owner paths have expected outcomes.

## Restrictions

Never trust client roles or grant blanket administrative access.
