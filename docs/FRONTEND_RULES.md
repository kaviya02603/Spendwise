# Frontend standards

Follow the supplied visual reference in the [proposal](../SpendWise_Project_Documentation.pdf) pp. 4–22. Preserve navy navigation, purple accents, pale surfaces, compact cards and existing design decisions as they become established. The proposal gives approximate tokens, an unauthenticated auth route, a mobile drawer and locally scrolling tables. Treat mobile and dark treatments as proposed variants.

Use functional React components with top-level Hooks in components or custom Hooks. Separate presentation, state and the shared REST client. Compose feature pages, reuse the layout/forms/chart wrappers and centralize auth and error handling. Protect routes for navigation and ensure the API independently authorizes data. Keep effects synchronized and clean up subscriptions and stale requests. Use lazy loading and rendering optimization when beneficial.

Provide pending, error, empty and success states. Validate forms for feedback, map server errors to fields and avoid duplicate submissions. Render untrusted content as text and avoid unsafe HTML. Connect functional pages to real APIs with persisted data. Apply privacy masking to all amount surfaces where approved, including chart tooltips, while keeping privacy display independent of server permissions.

Target applicable WCAG 2.2 AA. Use semantic labels, keyboard controls, visible focus, accessible charts and announcements, confirmation focus management, reduced motion and compliant contrast. Check 360, 768 and 1440 px layouts.

- [React Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
