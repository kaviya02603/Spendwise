# REST API standards

The PDF pp. 34–37 proposes `/api/v1`. Document each approved operation with method, path, authentication, CSRF, parameters, schemas, statuses, examples and paging in OpenAPI or equivalent. Prefer resource names. GET reads, POST creates or runs approved actions, PUT replaces, PATCH updates allowed fields and DELETE deletes or archives per contract. Keep existing clients compatible through additive changes or versioning.

Proposed success is `{"data":{}}` or `{"data":[],"meta":{"page":1,"total":20}}` for paginated lists. Errors use `{"error":{"code":"VALIDATION_ERROR","message":"Invalid input","fields":{}}}`. Return allowlisted fields only and sanitized production errors. Use schema validation for bodies, query, route params and relevant headers, reject unexpected fields and restrict methods. Derive identity from the session. Apply resource-level ownership throughout.

| Status | Use |
| --- | --- |
| 200 / 201 / 204 | Successful read or update / created / no response body |
| 400 | Malformed or otherwise invalid request |
| 401 / 403 | Missing or invalid authentication / authenticated action forbidden or CSRF rejected |
| 404 | Missing or unowned resource under the proposed concealment policy |
| 409 / 429 / 500 | Conflict / rate limit / unexpected failure |

PDF pp. 34 and 44 distinguish malformed JSON (400) from field validation (422), while the Phase 1 brief calls for 400 on invalid requests. Confirm the convention before implementing the affected contract and align tests and consumers.

Bound search, date filters and pagination. Allowlist sort keys and use stable ordering. The transaction proposal caps page size at 100. Record dedupe or idempotency behavior for financial writes and test repeated submissions. See [module endpoint inventory](MODULE_REQUIREMENTS.md) and [OWASP API Security](https://api-security.owasp.org/).
