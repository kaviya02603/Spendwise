# Module 08 — Notifications & Reminders

**Purpose and ownership.** Surface in-app due bills, renewals and budget warnings. Source feature is **Notifications & Reminders (FR-13)**. See PDF pp. 17, 25–26, 32–33, 37, 39 and 45–47.

## Functionality and submodules

- **Generation.** At login and periodic app refresh, evaluate owned due bills, subscription renewals and budget warning inputs. Honor the saved reminders preference. Create one notification per user/event using a deterministic dedupe key. A scheduler is a later option.
- **Inbox.** List reminders, display the unread bell badge, show empty state, mark read and dismiss. Keep dismiss/read state on the notification owned by the caller.
- **Integration.** Consume preference/context from Module 01, budget usage from Module 04, and due/renewal events from Module 06. The module owns notifications, while the source modules own commitments and budget policies.

## Inputs, outputs and API

| Method and path | Inputs | Output |
| --- | --- | --- |
| GET /notifications | Authenticated owner | Owned notification list and read state |
| POST /notifications/refresh | Authenticated owner and stored preferences | Refreshed notification list |
| PATCH /notifications/:id | Identifier, read, dismissed | Updated owned notification |

## Data, frontend and backend

- **PostgreSQL.** Own `notifications` with UUID, owner, kind (40), message (250), optional UTC due/read/dismissed timestamps, dedupe key (150) and audit timestamps. Enforce uniqueness on owner/dedupe key and index owner/read time. Read preferences and source facts from the owning modules.
- **React.** Bell badge in the shared shell, reminder list and empty state, labelled read/dismiss controls and state feedback. Shared form toasts signal action results and are independent of stored reminders.
- **Express.** Reminder controller and service own candidate evaluation, deduplicated inserts and read/dismiss updates. Interpret dates in the user's timezone. Keep timing and dismissal recurrence behavior within approved requirements.

## Dependencies, boundary and security

Requires Modules 01, 04 and 06. Use verified ownership, allowlisted PATCH fields, generic unavailable-resource responses and atomic uniqueness for repeated or concurrent refreshes. Minimize sensitive details in messages and logs. The proposed MVP provides in-app delivery during login and refresh. Delivery while the app is closed, email and verified-address opt-in are deferred.

**Acceptance.** Trace PDF T11. Repeated or concurrent refresh creates one notification per event. Verify disabled reminders, read/dismiss persistence and cross-user access denial.

## Reminder workflows

1. At login or a periodic in-app refresh, load the caller's reminder preference and timezone.
2. Read due/renewal candidates from commitments and warning facts from budgets for that owner.
3. Normalize each candidate to an event identity and attempt an owner-scoped insert.
4. Return the refreshed list and current unread state. The shell displays the derived badge.
5. The owner marks a reminder read or dismisses it. Separate timestamps retain both facts across reload.
6. Repeated or concurrent refreshes leave a single row per owner/event and preserve prior user state.

| Trigger | Owning source | Reminder responsibility |
| --- | --- | --- |
| Due or overdue bill | Module 06 | Identify eligible bill event and render in-app notice |
| Subscription renewal | Module 06 | Identify eligible occurrence and deduplicate notice |
| Budget threshold | Module 04 | Consume approved warning condition and deduplicate notice |

Use the account timezone for business dates and UTC for persisted timestamps. Respect disabled reminders at generation time.
Determining whether an old unread notice is hidden when reminders are disabled needs confirmation. Do not silently delete existing state.

## API outcomes and data contract

| Case | Result |
| --- | --- |
| GET /notifications | 200 with owned list/state |
| POST /notifications/refresh | 200 with current list after deduplicated generation |
| PATCH /notifications/:id | 200 with saved read/dismiss state |
| Unknown field or invalid read/dismiss value | 400 |
| Missing session / invalid CSRF on mutation | 401 / 403 |
| Unowned or missing notification | 404 |

| Field or key | Role |
| --- | --- |
| id, user_id | UUID PK and restrictive owner FK |
| kind, message | Required labels up to 40 and 250 characters |
| due_at | Optional UTC instant for event presentation |
| read_at, dismissed_at | Optional UTC instants preserving distinct user actions |
| dedupe_key | Required deterministic event key up to 150 characters |
| user_id, dedupe_key | Unique insert boundary |
| user_id, read_at | Indexed read/unread access |
| created_at, updated_at | Audit timestamps |

Use an atomic uniqueness-aware insert for refresh. A conflict on the same event key is a normal no-op, never a reset of read/dismiss state.
Bind queries and mutations to the verified owner. Avoid personal details in messages, response errors and test data where possible.

## UI and component requirements

- Put the labelled unread count and bell in the shared shell. Preserve meaningful keyboard focus when opening or closing the list.
- Display due context, read/dismiss actions, pending feedback, failure states and a clear empty inbox. Provide a visible text alternative to color-only state.
- Keep reminders distinct from transient success/error toasts. A toast can announce a completed action without creating a stored reminder.
- Server owns eligibility, timing, status and dedupe. Client only consumes the in-app API and invokes refresh at approved points.
- Consume [Identity preferences](MODULE_01.md), [Budget warning facts](MODULE_04.md) and [Commitment due events](MODULE_06.md). Do not mutate a source budget or obligation.
- Scope source lookups, keep refresh bounded and use safe parameterization, rate limiting and normal authenticated mutation controls.

## Verification and Definition of Done

| Check | Required observable result |
| --- | --- |
| T11 | Two refreshes for the same event yield one notification. |
| Concurrency and state | Concurrent refreshes dedupe without resetting read/dismiss timestamps. |
| Preferences and timezone | Disabled reminders stop new generation as approved. Local-date boundary cases produce consistent candidates. |
| Ownership | Another account cannot read or change a notification, even using its ID. |
| UI and accessibility | Badge, empty list, read and dismiss actions are understandable and usable by keyboard. |

- Confirm lead times, refresh cadence, due-date cutoffs, event-key semantics and dismissal recurrence. Background workers and email remain deferred.
- Done requires verified in-app generation, persistent read/dismiss state, scoped deduplication, concurrency and accessibility checks, and the shared [Definition of Done](../DEFINITION_OF_DONE.md).
