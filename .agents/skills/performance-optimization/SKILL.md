---
name: performance-optimization
description: "Investigate measured latency, resource usage or slow rendering in SpendWise."
---

# Performance Optimization

## Purpose and trigger

Investigate measured latency, resource usage or slow rendering.

## Inputs and project references

Locate the following before beginning. Representative workload, baseline, budget and safe test environment.

- [ARCHITECTURE](../../../docs/ARCHITECTURE.md)
- [DATABASE_RULES](../../../docs/DATABASE_RULES.md)
- [FRONTEND_RULES](../../../docs/FRONTEND_RULES.md)
- [TESTING](../../../docs/TESTING.md)

## Workflow

1. Measure baseline.
2. Trace requests and query plans.
3. Fix the dominant issue.
4. Measure again.

## Engineering standards and security checks

Bound resource use and preserve private cache isolation and correctness.

## Validation and testing

Compare timings with the same synthetic workload and rerun correctness checks.

## Output and completion

Deliver before and after measurements and tradeoffs. Improvement is measurable and responses remain correct.

## Restrictions

Avoid speculative caching, real account fixtures and premature complexity.
