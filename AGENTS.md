# SpendWise agent instructions

Read [Project rules](docs/PROJECT_RULES.md), [Constraints](docs/CONSTRAINTS.md) and [Module requirements](docs/MODULE_REQUIREMENTS.md) before changes. Consult the applicable architecture, security, layer and testing documents. Phase 1 is documentation and skills. Start implementation after owner approval of the framework and development plan.

- Understand the requirements, inspect existing files and dependencies, and clarify critical gaps. Use only approved fields, routes, modules and business rules.
- Follow the approved architecture and module boundaries. Preserve working behavior and UI. Reuse components, services and utilities. Favor small, maintainable changes and avoid unnecessary dependencies.
- Begin with trust boundaries and secure defaults. Enforce authentication, authorization, ownership and financial invariants where applicable. Never bypass security.
- Run relevant verification, inspect the diff and meet the [Definition of done](docs/DEFINITION_OF_DONE.md) before claiming completion. Report actual results, unresolved issues and limitations.

## Required skill routing

Read each applicable `SKILL.md` before starting its work. Combine skills when the change crosses boundaries.

| Skill | Required when |
| --- | --- |
| [frontend-development](.agents/skills/frontend-development/SKILL.md) | Build or change React pages, routing, forms, charts, or shared UI. |
| [backend-development](.agents/skills/backend-development/SKILL.md) | Implement or change Express handlers, services or middleware. |
| [database-development](.agents/skills/database-development/SKILL.md) | Design, change or review PostgreSQL schema, queries or migrations. |
| [authentication-authorization](.agents/skills/authentication-authorization/SKILL.md) | Change sessions, login, credentials, permissions or ownership checks. |
| [security-review](.agents/skills/security-review/SKILL.md) | Perform defensive review of a module or trust boundary before completion. |
| [api-development](.agents/skills/api-development/SKILL.md) | Define or change REST resources, payloads or error contracts. |
| [financial-logic](.agents/skills/financial-logic/SKILL.md) | Implement or verify money, reporting, savings, budget or payment rules. |
| [testing](.agents/skills/testing/SKILL.md) | Design or run verification for a change or module. |
| [debugging](.agents/skills/debugging/SKILL.md) | Diagnose a reproducible defect, build failure or unexpected behavior. |
| [code-review](.agents/skills/code-review/SKILL.md) | Review implementation changes before module completion or when asked. |
| [performance-optimization](.agents/skills/performance-optimization/SKILL.md) | Investigate measured latency, resource usage or slow rendering. |
| [documentation](.agents/skills/documentation/SKILL.md) | Create or update project rules, architecture, contracts or runbooks. |
| [deployment](.agents/skills/deployment/SKILL.md) | Prepare or execute authorized release, migration, rollback or restore work. |
| [module-integration](.agents/skills/module-integration/SKILL.md) | Connect a feature through UI, API and PostgreSQL in dependency order. |

## Documentation index

- [Api Standards](docs/API_STANDARDS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Backend Rules](docs/BACKEND_RULES.md)
- [Coding Standards](docs/CODING_STANDARDS.md)
- [Constraints](docs/CONSTRAINTS.md)
- [Database Rules](docs/DATABASE_RULES.md)
- [Definition Of Done](docs/DEFINITION_OF_DONE.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Development Plan](docs/DEVELOPMENT_PLAN.md)
- [Frontend Rules](docs/FRONTEND_RULES.md)
- [Module Requirements](docs/MODULE_REQUIREMENTS.md)
- [Project Rules](docs/PROJECT_RULES.md)
- [Security](docs/SECURITY.md)
- [Testing](docs/TESTING.md)

Official guidance for this file and skill discovery. [Codex AGENTS.md guide](https://learn.chatgpt.com/docs/agent-configuration/agents-md) · [Codex Agent Skills](https://learn.chatgpt.com/docs/build-skills)
