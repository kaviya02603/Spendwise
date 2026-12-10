# Coding standards

- Use descriptive names and camelCase for JavaScript variables and functions, PascalCase for React components and types, and snake_case for PostgreSQL tables, columns and indexes. Match component filenames to their names and use consistent descriptive filenames within each backend layer.
- Honor existing secure conventions. With no prior convention, use two-space indentation and one module system per package. Group external imports before local imports and use named exports for shared utilities; follow framework entry-point conventions.
- Keep functions focused, favor early validation and compose shared UI or services when behavior is genuinely shared. Encapsulate HTTP, persistence and configuration at their boundaries.
- Explain non-obvious decisions, constraints and concurrency invariants in comments. Document public interfaces, errors and compatibility requirements. Remove obsolete code and imports. Use named domain constants and environment configuration.
- Await asynchronous work and propagate errors to the appropriate boundary. Use cleanup for subscriptions, locks and connections. Handle intentional background work explicitly. Use structured, redacted logging in production. Surface failures and resolve placeholders before completion.
- Use compatible ESLint and Prettier configurations when introduced in implementation. Keep formatting, lint, type checking and build checks reproducible and avoid unrelated formatting churn.
