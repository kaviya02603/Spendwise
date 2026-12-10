# Module 01 — Identity, Profile & Application Shell

**Purpose and ownership.** Establish the private account boundary and own account identity, credentials, preferences and the shared authenticated layout. Source features are **User Authentication (FR-01)** and **Profile & Settings (FR-14)**. See the [project PDF](../../SpendWise_Project_Documentation.pdf) pp. 5, 18, 21–24, 28, 32, 34–37, 39, 41 and 43–45.

- **PDF requirements.** Use a short-lived JWT cookie, verify the current password before changing it, and invalidate older JWTs via the token version. The PDF proposes CSRF tokens plus Origin checks and uses 422 for invalid fields.
- **Owner-approved decisions.** Invalid or unexpected fields return 400. Signup seeds the [approved category catalogue](MODULE_02.md) atomically. Logout revokes only the authenticated session.
- **Scope.** Authentication belongs to the previously authorized implementation. Profile, settings and broader shell integrations are documented for the full proposal. Their inclusion here does not extend implementation authorization. OAuth, password recovery and account deletion remain deferred. The PDF's short session and re-login flow specifies no refresh-token mechanism.
- **Shared references.** Follow [project rules](../PROJECT_RULES.md), [constraints](../CONSTRAINTS.md), [architecture](../ARCHITECTURE.md), [API standards](../API_STANDARDS.md), [security](../SECURITY.md), [frontend](../FRONTEND_RULES.md), [backend](../BACKEND_RULES.md), [database](../DATABASE_RULES.md) and [testing](../TESTING.md) requirements.

## Functionality and submodules

- **Authentication.** Register, log in, log out, restore an active session and show/hide the password. Register atomically with settings initialization and Module 02's category seed. Verify credentials and issue a short-lived JWT session. Clear the cookie at logout and apply the project-confirmed current-session revocation rule.
- **Profile and preferences.** View the account, edit full name, change password after verifying the current password, and persist theme, privacy, sidebar, reminder and timezone preferences. Keep email read-only. Password changes invalidate older JWTs through the token version.
- **Shared shell.** Own React Router, AuthProvider, protected AppLayout, shared API client and navigation. Use a desktop sidebar with collapse state and accessible icon labels, plus a mobile drawer. Apply theme and masking across routes, including chart labels and tooltips. Host global search UI over Module 02 and 03 data, Module 07 quick-action entry points and Module 08's bell component. Keep authentication screens outside the shell.

## Inputs, outputs and API

Paths are relative to `/api/v1`.

| Method and path | Inputs | Success | Expected rejection |
| --- | --- | --- | --- |
| POST /auth/register | fullName, email, password | 201 with public user and session cookie in current source | 400 invalid fields, 409 duplicate email, 429 throttled |
| POST /auth/login | email, password | 200 with public user and signed cookie | 400 invalid input, 401 generic credential error, 429 throttled |
| POST /auth/logout | Current session; no fields | 204 with cookie cleared and session revoked in current source | 401 invalid session, 403 CSRF rejection |
| GET /auth/me | Current session; no body | 200 with public user | 401 expired, revoked or missing session |
| GET /profile | Current session; no body | Proposed 200 with owned profile | 401 invalid session |
| PATCH /profile | fullName | Proposed 200 with updated profile | 400 invalid or extra fields, 401 invalid session, 403 CSRF rejection |
| PUT /settings | Complete preference object | Proposed 200 with saved preferences | 400 invalid or incomplete fields, 401 invalid session, 403 CSRF rejection |
| POST /profile/password | currentPassword, newPassword | Proposed 200 with password change and session reset | 400 invalid fields, 401 invalid session, 403 CSRF rejection; wrong-current-password status remains open |

Registration and login are the only public endpoints. Apply same-origin protection to cookie-setting and cookie-authenticated mutations. Use the shared JSON envelope, with no body on 204. Unexpected failures return generic 500 responses with private request-ID diagnostics. Preserve the existing public auth projection of `id`, `email` and `fullName`. Token claims, hashes and internal identifiers beyond the public user ID stay out of responses.

## Data, frontend and backend

- **PostgreSQL.** Own `users` with UUID, unique normalized email (254), bcrypt password hash, full name (100), token version default 0 and UTC audit timestamps. Own one-to-one `user_settings` keyed by `user_id` with LIGHT/DARK/SYSTEM theme, privacy mode and sidebar collapsed default false, reminders enabled default true, timezone default Asia/Kolkata and update timestamp. Current-session revocation uses the approved session mechanism. The existing application uses a `sessions` table, an implementation detail beyond the PDF's original schema.
- **React.** Standalone auth forms, accessible password toggle and settings tabs, labelled inputs, accessible switches, focus states and persisted theme. Use CSS variables and system color preference. Mask only presentation when privacy mode is enabled.
- **Express.** Auth/profile/settings controllers and services, centralized validators, rate limits and request middleware. Provide authenticated identity and privacy/preferences to consumers, trigger Module 08 refresh after login when integrated, and keep its generation logic in Module 08.

## Dependencies, boundary and security

PostgreSQL, migrations and the common application scaffold precede this module. Module 02 supplies the seed catalogue and participates in the registration transaction. Module 01 owns transaction orchestration for signup and never exposes independent public seed operations. Feature data and notification state remain with their domain owners.

Normalize email and validate supported name and password inputs. Verify JWT algorithm, expiry, issuer, audience and token version. Use HttpOnly, Secure, SameSite cookies, same-origin HTTPS where practical, CSRF protection, generic credential errors, IP/account throttling and redacted logs. Keep password hashes and session secrets out of responses. OAuth and recovery remain deferred even where shown in the reference.

### Password policy

- Registration requires at least 15 Unicode code points and rejects inputs above bcrypt's 72-byte capacity before hashing. Spaces, emoji and other Unicode are supported within that capacity. A small local list blocks selected common passwords. The registration form gives length-based feedback.
- Existing bcrypt credentials retain their original sign-in rules. Passwords are passed through without trimming or normalization. Password changes still need an endpoint and must use the same new-password validation as registration.
- The target is 15–128 Unicode code points with full-input Argon2id hashing and breach screening on password creation and change. Node's built-in Argon2id requires Node 24.7 or newer and is a release candidate. Supporting Node 22 would require an approved dependency. Start evaluation at 19 MiB, two iterations and parallelism one, then benchmark under concurrent load. [NIST password guidance](https://pages.nist.gov/800-63-4/sp800-63b.html) · [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) · [Node crypto](https://nodejs.org/api/crypto.html)
- After approval, verify existing bcrypt credentials under their original rules before rehashing. Use a conditional update against the verified hash to avoid overwriting a concurrent password change. An offline breach corpus keeps lookup data local. The alternative is a server-side padded Pwned Passwords range query that sends only a five-character hash prefix and compares suffixes locally. [Pwned Passwords API](https://haveibeenpwned.com/API/v3)

The proposal's server-side access model is one authenticated owner per account. The service takes identity from verified middleware, never from a request-supplied owner or role. Use parameterized Prisma queries and safe React text rendering to avoid SQL injection and XSS. Keep secrets in validated environment configuration, minimize private fields in projections and apply shared CSP, body limits and TLS rules.

## Account workflows

1. A visitor enters full name, email and password in the registration form.
2. The server validates and normalizes the fields, then hashes the password before writing.
3. The account, settings, approved category defaults and initial session commit together.
4. A successful login verifies credentials and issues a fresh session. The protected shell loads the public user projection.
5. On reload, session restoration uses GET /auth/me. Missing, expired or revoked credentials return the user to authentication.
6. A profile update persists the name. Settings PUT replaces the complete approved preference object.
7. A password change verifies the current password and changes the hash and token version atomically.
8. Logout revokes only the current session and clears its cookie. Other sessions remain usable.

## Validation, failures and concurrency

- Trim the display name before validating the required value and 100-character ceiling. Normalize, validate and bound email at 254 characters. Apply the password policy above.
- Keep email read-only in profile displays and reject it as a mutable PATCH field. Validate the full settings object, including the theme enum, Boolean preferences and supported timezone.
- Enforce database uniqueness under concurrent signup. Only the winning request can create an account, settings, defaults and session. Return a generic 409 for the conflict.
- The transaction must roll back on settings, category or session failure. Send the cookie only after commit. On a transient error, preserve the form context and avoid disclosing database details.
- Protect password change from stale verification under concurrent writes. The hash update and version increment must commit together, and every later request carrying an old version must fail. An invalid current password leaves both fields untouched.
- Restoration distinguishes a rejected credential from an unavailable API. Route an unauthenticated user to sign-in and surface a retryable availability error when the service cannot verify identity.

## Schema and security invariants

| Store | Keys and checks | Query purpose |
| --- | --- | --- |
| users | UUID PK, email VARCHAR(254) unique, password_hash TEXT, full_name VARCHAR(100), nonnegative token_version default 0, created_at and updated_at | Indexed login lookup and account projection |
| user_settings | user_id PK and restrictive FK, theme enum, privacy_mode and sidebar_collapsed default false, reminders_enabled default true, timezone VARCHAR(64) default Asia/Kolkata, updated_at | Single preference record per account. The current schema defaults theme to SYSTEM. |
| sessions, current implementation | UUID PK, required restrictive owner FK, expires_at and expiry index | Resolve session ID and enforce expiry/revocation |

- Check JWT signature, algorithm, issuer, audience, expiration, subject and session binding. Compare token version against current account state.
- Bcrypt must receive the validated UTF-8 byte range. Keep secrets and credential data out of logs, client state and local storage.
- Use secure cookie options in production, require CSRF/origin checks on writes, and avoid permissive credentialed CORS.
- Throttle IP and normalized account attempts. Keep sensitive diagnostics private and correlate failures with request IDs.
- Keep session parsing in middleware and protected routes behind backend authorization. React route checks provide navigation behavior only.
- If password update races with session issuance, the previous token version must fail subsequent verification.
- Reuse the indexed email and session lookups, select only needed fields and benchmark the bcrypt cost in an isolated environment. Avoid adding a second session implementation or duplicating protection across controllers.

## Shell behavior and boundaries

- Use the PDF's navy sidebar, purple accents and responsive drawer. Keep login and registration outside protected navigation.
- Restore focus after dismissing the drawer. Provide labelled controls, keyboard navigation, pending states, form errors and reduced-motion treatment.
- Apply light/dark/system behavior from preferences and mask monetary presentation consistently across downstream components.
- Debounce global search and combine the category/ledger owners' scoped results. Keep search transport and result merging in the shell and avoid duplicating domain queries.
- Keep API calls and session state shared across feature routes. Avoid repeated restoration requests from individual pages.
- Preserve the approved React/TypeScript, Tailwind-oriented design and Express/Prisma/PostgreSQL architecture. Reuse the current router, shared client and server data access when extending the shell. Keep controllers thin and session/business logic in services.
- Label the password-visibility control, keep it keyboard-operable without submitting the form, and ensure its accessible name reflects the current action. Use semantic labels, visible focus and inline validation, and announce loading, empty, success and error states.
- Keep the mobile drawer within the viewport, provide keyboard dismissal and restore focus to its trigger. Use restrained motion and honor reduced-motion preferences.
- [Dashboard](MODULE_07.md) owns quick actions and their destination forms. [Reminders](MODULE_08.md) owns the bell's data, badge count and read/dismiss state. The shell provides mounting points and authorized navigation without duplicating either service.
- [Category Management](MODULE_02.md) and [Transaction Ledger](MODULE_03.md) own search sources. Ignore stale results and distinguish no matches from failures. Apply privacy masking to search amounts as well as tables, totals, charts and tooltips, including their accessible text.

## Evidence, open decisions and Definition of Done

**Source observed.** The repository contains registration/login/logout/restoration routes, PostgreSQL session storage, signup seeding, a shared client and router-driven authenticated workspace. Current files use HS256, a 30-minute session and server-side session deletion on logout, with an exact Origin and custom-header check on mutations. The workspace provides baseline sidebar navigation. Separate profile/password/settings routes, the full persisted settings UI and additional shell integrations are broader proposal work. The PDF names AuthProvider and AppLayout as architectural roles; current session state and workspace provide the baseline to reuse.

**Remaining decisions.** Confirm the full settings payload and supported timezone identifiers, profile response and wrong-current-password status, and whether password change signs out the caller or issues a new session. Define global-search result and navigation contracts and the notification refresh trigger when those features are authorized. Reconcile the PDF's CSRF token-plus-Origin design with the current exact-Origin/custom-header implementation before claiming full proposal conformance. Confirm production origin/proxy configuration, authenticated API rate limiting and expired-session retention. Review duplicate-email enumeration behavior while preserving the current 409 contract unless explicitly changed. None of these decisions requires modifying the existing schema for this documentation task.

| Check | Required observable result |
| --- | --- |
| T01 and rollback | Valid signup returns 201. Forced failure leaves no account, settings, category seed or issued session. |
| T02 | Wrong or unknown credentials produce the same generic 401 response. |
| T12 | Saved dark theme survives reload. |
| T13 | A protected mutation without valid CSRF evidence returns 403 and persists nothing. |
| T14 | At 360 px the drawer is usable with no page overflow. |
| Invalid or duplicate registration | Invalid or extra fields return 400 without writes. Concurrent equal normalized emails result in one account and one 409, with one complete default set. |
| Valid login, restoration and expiry | Valid login returns 200 and a secure production cookie; reload restores the same user via GET /auth/me. Missing, tampered, expired or revoked credentials return 401. |
| Current-session logout | Sign in twice. Replaying the logged-out cookie returns 401 while the other session still returns 200. |
| Password change | Incorrect current password causes no hash or version change. After a valid change the previous password cannot log in and both prior JWTs return 401. |
| Profile and preferences | Save name and allowed preferences, reload and confirm persisted values. Email stays unchanged and invalid or incomplete writes leave stored settings intact. |
| Protected routes and cross-account access | Anonymous deep links lead to sign-in; protected API reads return 401. An Account B session cannot expose or modify Account A's profile or financial search results. |
| Cookie, origin and rate limits | Check Secure/HttpOnly/SameSite production cookie attributes, reject cross-origin and incomplete CSRF requests, and return 429 once the configured auth limit is reached. |
| Safe inputs and projections | Markup-like names display as text, injection-like input cannot change query scope, and no hash, token, secret or credential is returned in error data or written to logs. |
| Accessibility and desktop/mobile | Check 360, 768 and 1440 px, keyboard-only sign-in, visible focus, drawer focus restoration, toggle labels, and reduced-motion operation. |
| Theme, privacy and shell integrations | Verify all three themes and system theme changes, amount masking in text and charts, owned search results, and correct quick-action and bell destinations once those features are in scope. |

**Definition of Done.** Resolve open contract and security decisions for the authorized slice, verify persistence and rollback on isolated PostgreSQL, run unit/API/integration/browser cases with synthetic accounts, and record actual state and coverage per the shared [Definition of Done](../DEFINITION_OF_DONE.md). The authentication slice has clear requirements for continued work. The full profile/settings and shell slice requires authorization and the affected decisions above. This audit specifies verification scenarios without claiming their execution.
