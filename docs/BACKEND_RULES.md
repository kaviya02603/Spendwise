# Backend standards

Use Express route modules and reusable middleware for request identifiers, authentication, authorization, CSRF, validation, limits and standardized errors. Validate untrusted shape before domain processing. Route handlers call thin controllers. Put financial logic, transaction boundaries and policy decisions in services, and database queries in the designated data-access layer. Reuse ledger, ownership and aggregation logic.

Validate configuration during startup. Keep app assembly independent of process startup so test callers can mount it. Configure proxy trust, request size and time limits for the environment. Use explicit async/await and error propagation compatible with the installed Express version. Centralize client-safe JSON errors and log sanitized diagnostics with request IDs. Avoid unhandled rejections, lost cleanup and raw exception exposure.

Plan for database and network failures with bounded timeouts and safe recovery. Retry only operations known to be safe to repeat. On shutdown stop accepting traffic, allow in-flight requests to finish within a deadline and release pooled connections. Return minimal readiness and health details.

- [Express production security](https://expressjs.com/en/advanced/best-practice-security/)
- [Node.js security best practices](https://nodejs.org/learn/getting-started/security-best-practices)
