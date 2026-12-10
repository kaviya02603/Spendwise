---
name: api-development
description: "Define or change REST resources, payloads or error contracts in SpendWise."
---

# Api Development

## Purpose and trigger

Define or change REST resources, payloads or error contracts.

## Inputs and project references

Locate the following before beginning. Approved endpoint, callers and backward compatibility requirements.

- [API_STANDARDS](../../../docs/API_STANDARDS.md)
- [BACKEND_RULES](../../../docs/BACKEND_RULES.md)
- [SECURITY](../../../docs/SECURITY.md)

## Workflow

1. Identify existing consumers.
2. Define verbs, inputs, schemas and status.
3. Implement allowlists and response projection.
4. Update contract.

## Engineering standards and security checks

Enforce authentication, ownership, bounds and safe error mapping.

## Validation and testing

Verify success, malformed input, access denial, conflict and compatibility.

## Output and completion

Deliver contract update and API test evidence. Route behavior matches the documented contract.

## Restrictions

Escalate unresolved contract conflicts and avoid invented fields.
