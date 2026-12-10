# Security

Use applicable OWASP ASVS Level 2 as the verification target. For each module record the ASVS version, applicable controls, evidence and rationale for exclusions. Threat-model browser, API, database, proxy and operational trust boundaries. Use independent controls for validation, authorization, storage and transport.

## Identity and ownership

Use Argon2id or tuned bcrypt. The MVP proposal uses bcrypt with a benchmarked cost and the stated 12–72 UTF-8-byte password policy. Hash on registration, rate-limit by account and IP, and use generic credential errors and enumeration-resistant flows. Verify JWT signature, algorithm allowlist, expiry, issuer and audience. Use short-lived credentials with minimal claims and a revocation strategy covering logout and password change. Keep credentials out of localStorage and use HttpOnly, Secure, appropriately SameSite cookies with CSRF tokens and Origin checks as applicable. Rotate and revoke refresh credentials if later approved. If password reset is approved, issue cryptographically secure expiring single-use credentials and invalidate them on completion. OAuth and recovery are deferred in the proposal.

Deny by default and derive identity from verified context. Scope reads, writes, aggregates and relation checks to the authenticated owner. Enforce action-level permissions independently of the UI. Apply RBAC when a role model is approved and keep private records private even from administrators by default.

## Request and data protections

- Validate body, query, route parameters, relevant headers, content type and HTTP method. Allowlist writable and returned fields. Use bounded payloads, pagination, rate limits and timeouts. Prevent mass assignment, prototype pollution and unsafe deserialization.
- Parameterize SQL, allowlist dynamic identifiers and reject unapproved command, path or outbound URL handling. Use safe text rendering, restrictive CSP/security headers, frame protection, exact credentialed CORS origins, TLS and correct proxy trust. Address XSS, CSRF, injection, SSRF, path traversal, clickjacking, session hijacking and replay through controls appropriate to the boundary.
- Validate environment configuration at startup. Use environment secrets or an approved secret manager and placeholders in examples. Keep secrets and private records out of source, browser bundles, logs, fixtures and error payloads. Protect backups and database links with encryption in transit and appropriate at-rest controls. Define retention and deletion before release.
- Use maintained packages, verify provenance, preserve lockfiles, install reproducibly, and review lifecycle scripts and breaking changes. Run dependency audits, secret scans and static security checks. Review upgrades rather than automatically forcing dependency changes.
- Use DB constraints, idempotency and transactional writes to prevent duplicate charges, race conditions and business logic failures. Add structured sanitized request IDs for investigation.

## Design risks to resolve

| Risk | Proposed response |
| --- | --- |
| Broken object-level authorization across linked records and aggregate routes | Scope filters to the user and enforce same-user relationships with composite keys or equivalent transactional enforcement. |
| JWT replay after logout | The PDF describes clearing the cookie and token-version revocation for password change. Confirm how logout invalidates the intended session on the server and test revocation. |
| Cookie-based CSRF and proxy misconfiguration | Verify origin and cookie topology, CSRF for mutations and accurate proxy trust in staging. |
| Duplicate charges or over-allocation during concurrent writes | Use unique event constraints, a shared lock order and atomic checks, plus concurrency evidence. |
| Financial data exposure by logs, caches, backups or deployment configuration | Redact payloads, isolate private responses and protect artifacts. |

These design risks remain open for the affected modules. The Express foundation smoke test verifies non-cacheable responses, security headers and a generic missing-route response. PostgreSQL checks verify account uniqueness and the restrictive settings relationship on an isolated instance. Session, CSRF and authenticated ownership verification remain pending.

The initial backend dependency audit reported three high-severity entries from one Effect advisory in Prisma's CLI dependency chain. A scoped override pins Effect 3.22.1 under `@prisma/config`. The subsequent install audit reported zero known vulnerabilities, and Prisma schema validation passed with the override installed. Reevaluate the override when Prisma updates its dependency. [GitHub security advisory](https://github.com/advisories/GHSA-7589-6fvf-x4pw)

## Official references reviewed

- [OWASP Top 10](https://owasp.org/projects/top-ten)
- [OWASP API Security Top 10](https://api-security.owasp.org/)
- [OWASP ASVS](https://asvs.owasp.org/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
- [MITRE CWE](https://cwe.mitre.org/)
- [Express production security](https://expressjs.com/en/advanced/best-practice-security/)
- [Node.js security best practices](https://nodejs.org/learn/getting-started/security-best-practices)
