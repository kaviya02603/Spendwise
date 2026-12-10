---
name: backend-development
description: "Implement or change Express handlers, services or middleware in SpendWise."
---

# Backend Development

## Purpose and trigger

Implement or change Express handlers, services or middleware.

## Inputs and project references

Locate the following before beginning. Approved contract, domain invariants and affected services.

- [BACKEND_RULES](../../../docs/BACKEND_RULES.md)
- [ARCHITECTURE](../../../docs/ARCHITECTURE.md)
- [SECURITY](../../../docs/SECURITY.md)

## Workflow

1. Trace middleware and errors.
2. Implement a narrow service.
3. Place persistence in the data layer.
4. Map errors centrally.

## Engineering standards and security checks

Use explicit inputs, owned queries, safe logging and reusable async handling.

## Validation and testing

Run service and PostgreSQL integration checks including failure and rollback.

## Output and completion

Deliver backend change with command results. Handlers remain thin and failure leaves consistent state.

## Restrictions

Keep transport details out of domain code.
