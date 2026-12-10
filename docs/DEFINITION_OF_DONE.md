# Definition of done

- Verify approved acceptance criteria through React and Express against PostgreSQL, including persistence after reload and regression checks for existing workflows.
- Authentication, action authorization, record ownership and server validation are enforced. Data access is parameterized and safe under concurrent calls. Financial amounts and totals reconcile with canonical records.
- Expected failures are handled across layers and errors are safe. UI accessibility, responsiveness and loading/error/empty/success states are verified. Placeholders are resolved.
- Relevant tests, lint, format checks, applicable type checks and production builds pass. Record actual commands and results.
- Review the diff for scope and correct entry points, SOLID and DRY, dependency risks, leaks, accessibility, query and rendering performance. Complete applicable ASVS Level 2 verification and block release with unresolved critical/high security findings.
- Update contracts and operational docs. Record remaining lower-risk findings, verification limitations and completion status with evidence. Production readiness requires its own evidence and approval.
