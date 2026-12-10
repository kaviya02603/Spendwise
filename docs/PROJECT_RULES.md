# Project rules

Build SpendWise as a private personal-finance modular monolith. Phase 1 authorizes Markdown and skill changes. Phase 2 requires owner approval of the framework and development plan. The [module register](MODULE_REQUIREMENTS.md) records the proposed scope from the owner-supplied PDF. Resolve critical missing or conflicting requirements before implementing the affected behavior.

Preserve working routes, data, components and approved UI. Keep changes small, reviewable and bounded by the task. Inspect manifests and lockfiles before adding a library. Prefer the existing dependency or platform capability when it meets the requirement.

Use SOLID pragmatically. Give each component, controller and service a single responsibility. Extend behavior through small composition points when there is demonstrated variation (open/closed). Keep replacements compatible with the interface and observable behavior (Liskov substitution). Pass narrow dependencies and props (interface segregation). Supply repository, clock or other boundaries to domain services where it helps testing (dependency inversion).

Apply DRY, KISS and YAGNI. Keep one source of truth per rule, high cohesion and low coupling. Compose React components and services. Use defensive checks at trust boundaries, fail-safe defaults and least privilege. Design for readability and testability and add patterns only when they solve an observed problem.

Follow the [constraints](CONSTRAINTS.md), [security standards](SECURITY.md) and [completion gates](DEFINITION_OF_DONE.md). Report evidence, open risks and limitations.
