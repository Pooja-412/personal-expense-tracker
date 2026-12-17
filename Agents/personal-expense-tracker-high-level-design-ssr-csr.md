# High-Level Design with SSR and CSR
## Personal Expense Tracker

**Version:** 2.0  
**Recommended architecture:** Next.js App Router modular monolith  
**Technology:** React, Next.js on Node.js, MongoDB

## 1. Recommendation

Use **Next.js with the App Router** as the React and Node.js application. Next.js supports server-rendered React pages and browser-interactive React components in the same project. Use MongoDB from server-only modules. For this beginner project, do not add a separate Express API unless your course or deployment specifically requires Express; Next.js Route Handlers provide API endpoints when needed.

This reduces duplicate servers and lets the server render private dashboards directly from the database. Next.js pages and layouts are Server Components by default; Client Components are used for interactivity and browser APIs. [Next.js Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components), [Next.js Backend for Frontend](https://nextjs.org/docs/app/guides/backend-for-frontend).

## 2. System overview

```mermaid
flowchart LR
    U[User browser] -->|HTTPS request and secure session cookie| N[Next.js app on Node.js]
    N -->|Server Components read data| S[Server-only services and authorization]
    H[Client Components: forms, filters, charts] -->|Server Action or Route Handler request| S
    S -->|TLS, least-privilege DB account| M[(MongoDB Atlas)]
```

The browser never receives database credentials and never connects directly to MongoDB. Server-only code checks the session, role, and record ownership before reading or changing financial data.

## 3. SSR and CSR in this application

### Server-side rendering (SSR)

The Next.js server runs React code for a request and returns ready-to-display HTML. For the private dashboard, the server reads the session, verifies the user, fetches only that user’s transactions and totals, and renders the initial page. This can make the first page display useful content before the browser finishes loading its JavaScript.

Use SSR for:
- Private dashboard's initial totals and recent transactions.
- Transaction history's initial page of results.
- Account and settings pages that require a signed-in user.
- Login/register pages as server-rendered shells; the forms can be interactive client components.

Private, user-specific results must not be shared or publicly cached. The server must authorize each data access even if a page guard already redirected an unauthenticated user.

### Client-side rendering (CSR)

After the initial HTML arrives, the browser hydrates interactive Client Components: React attaches event handlers and local state. Those components handle actions that benefit from immediate interaction.

Use CSR for:
- Transaction forms, input state, validation feedback, and submit buttons.
- Month/category filters and pagination controls.
- Interactive charts and dialogs.
- Small dashboard interactions such as changing the selected month.

Only components that need state, event handlers, effects, or browser APIs should be marked with `'use client'`. Keep database access and secrets in server-only modules; pass only the minimum display data to client components.

### Combined flow (hybrid rendering)

1. Browser requests `/dashboard` with its session cookie.
2. Next.js server validates the session and loads the user's dashboard data.
3. Server Components render HTML and send it to the browser.
4. The browser displays the page, then hydrates interactive Client Components.
5. User changes a filter or submits a transaction; a Server Action or Route Handler validates the request, checks authentication/authorization again, updates MongoDB, then returns the result or refreshed UI.

SSR controls the first render and secure server data access. CSR provides responsive interactions after the page loads. Next.js also supports client-side transitions after navigation. [Next.js navigation and rendering](https://nextjs.org/docs/app/getting-started/linking-and-navigating).

## 4. Next.js application modules

```text
app/
  (public)/login/page.tsx
  (public)/register/page.tsx
  (private)/dashboard/page.tsx
  (private)/transactions/page.tsx
  (private)/settings/page.tsx
  api/transactions/route.ts       # optional HTTP API endpoint
  actions/transactions.ts         # optional server mutations
components/
  transaction-form.tsx            # Client Component
  transaction-filters.tsx         # Client Component
  spending-chart.tsx              # Client Component
lib/
  auth/                            # server-only session and password helpers
  db/                              # MongoDB connection and models
  services/                        # business rules and data access
  validation/                      # input schemas
  authorization/                   # role and ownership checks
```

Use Next.js Server Components for data-driven page rendering. Use Client Components for interactive elements. Use Route Handlers when an HTTP API is needed by browser requests or another client. Server Actions can be convenient for form mutations, but must be treated as public entry points: validate inputs and check permission inside each action. Next.js Route Handlers are publicly reachable endpoints and must apply authentication and authorization. [Next.js Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers).

## 5. Data access and authorization

Recommended collections:
- `users`: normalized email, password hash, role, timestamps.
- `transactions`: user ID, type, amount in minor units, currency, category, date, note, timestamps.
- `sessions`: session records if using a database-backed session store.
- `budgets`: optional later feature.

Use a single server-only service layer for transaction queries. Every query should scope the document to the current user, such as `{ _id: transactionId, userId: session.userId }`. Do not rely on the UI hiding a button, and do not trust a `userId` or `role` sent by the browser. Set `userId` from the verified session on the server.

## 6. Authentication and security

- Use bcrypt for password hashing if selected; store only hashes and use async APIs.
- Use a maintained authentication/session approach. Store the session in an `HttpOnly`, `Secure` production cookie with an appropriate `SameSite` value; consider a server-side session store for revocation.
- Protect cookie-authenticated mutations against CSRF.
- Validate every form and API/action input on the server with an allowlist. Reject unexpected fields and avoid passing arbitrary client objects into MongoDB queries or updates.
- Use role checks and ownership checks on every sensitive server operation.
- Add request rate limits to sign-in, registration, and password reset.
- Set secure response headers. In Next.js configure security headers (including a carefully tested Content Security Policy) through framework/hosting configuration; Helmet is primarily an Express middleware and is not automatically applied to Next.js rendering.
- Keep secrets in server-only environment variables; never prefix database credentials with `NEXT_PUBLIC_` or pass them as client props.
- Use HTTPS, strict database network access, a least-privilege MongoDB user, backups, and safe logs.

## 7. Rendering, caching, and privacy rules

- Treat dashboard, transaction, and report data as private and user-specific.
- Do not statically generate or publicly cache authenticated financial pages.
- Ensure cached data access is scoped to the current request/user; do not use a shared cache key that could mix users' data.
- Pass only serializable, display-safe fields to Client Components. Never pass password hashes, session secrets, or database objects.
- After a mutation, refresh or revalidate only the current user's page/data.

## 8. Deployment

Deploy the Next.js app on a Node.js-compatible host with HTTPS. The Next.js runtime serves SSR pages and route handlers. Connect to MongoDB Atlas over TLS using a server-only secret. Restrict database network access to the application's trusted network where supported. Store secrets in the host's secret manager, use separate development and production databases, and enable backups and error monitoring.

## 9. If Express is a strict requirement

If the project specifically requires Express, use this alternative:

```text
Browser ↔ Next.js SSR React frontend ↔ Express API ↔ MongoDB
```

The Next.js server fetches private data from Express using a server-side request and forwards the user's session securely. The browser may still call Express for interactive actions. This adds a second server and more session/CORS configuration, so use it only when Express is required or the API will serve other clients. Keep all ownership and role checks in Express, since it remains the trusted backend.

## 10. Build sequence

1. Learn React fundamentals, then Next.js App Router basics.
2. Build static pages and identify which components need browser interactivity.
3. Connect MongoDB only from server-only code and add user/transaction models.
4. Implement login/session handling and protected server data access.
5. Build the dashboard as a Server Component that loads the signed-in user's data.
6. Add Client Components for transaction forms, filters, and charts.
7. Implement each mutation with server-side validation, authentication, role checks, and ownership checks.
8. Confirm one account cannot see or change another account's data.
9. Configure secure cookies, CSRF defenses, headers, rate limits, environment secrets, HTTPS, and database restrictions.
10. Add budgets, exports, and shared accounts only after the first secure flow works.

## 11. Acceptance criteria

- Initial dashboard HTML contains the signed-in user's summary and no other user's data.
- Unauthenticated requests to private routes redirect or return unauthorized responses.
- Client Components contain no MongoDB connection or secrets.
- Every server action and Route Handler validates input and repeats authorization checks.
- Changing a transaction ID cannot expose another user's record.
- Financial pages are not publicly cached or statically shared between users.
- Browser-side filters and forms work after hydration and show useful loading/error states.

## 12. Key terms

- **SSR:** the server renders HTML for a request before sending it to the browser.
- **CSR:** the browser runs React JavaScript to render or update interactive parts of the interface.
- **Hydration:** React attaches event handlers to HTML that was already rendered by the server.
- **Server Component:** React component that runs on the server and can access server-side data when designed safely.
- **Client Component:** component marked with `'use client'` that supports browser state, events, effects, and browser APIs.
- **Hybrid rendering:** a page uses server-rendered content plus client-rendered interactivity.

## 13. Complete application feature inventory

### Account and security features
- Register, sign in, sign out, and view/update basic profile settings.
- Change password and recover a forgotten password using a short-lived, single-use reset link.
- Optional email verification and multi-factor authentication in a later release.
- Enforce role permissions and user ownership on the server.

### Money management features
- Create, read, update, and delete income and expense records.
- Categorize records, select currency and date, and add an optional note.
- Search, filter, sort, and paginate transaction history.
- Show monthly income, expenses, and net balance.
- Later: category budgets, spending charts, recurring entries, CSV export, and household sharing.

### Admin and support features
- Admin can list, disable, or restore accounts and change roles through protected actions.
- Record administrative and security actions in the audit log.
- Admin access to transaction contents remains off by default.

### User-visible experience
- Responsive dashboard and navigation.
- Loading, empty, success, and error states.
- Confirmation before destructive actions.
- Accessible labels and keyboard-operable forms.
- Optional user activity history that shows event type and time, without exposing technical log data.

## 14. Logging and audit design

Logging records events so the developer can diagnose failures and investigate suspicious actions. Use two separate purposes:

1. **Operational logs** help diagnose service health and errors. They are written as structured server logs and sent to the hosting platform's log service.
2. **Audit events** record important account and data actions for accountability. Store these as a separate, access-controlled collection if you need durable in-app history.

Next.js supports instrumentation hooks for connecting logging and monitoring tools. [Next.js Instrumentation](https://nextjs.org/docs/app/guides/instrumentation). OWASP recommends recording security events while avoiding passwords, session identifiers, tokens, and sensitive personal data in logs. [OWASP Logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).

### Events to record

- App start, shutdown, and database connection failures.
- Login success and failure, logout, session expiration, password reset requested/completed.
- Registration, profile change, account disable/restore, and role changes.
- Authorization failures, rejected validation, rate-limit events, unexpected API errors.
- Transaction created, updated, or deleted: record actor ID, transaction ID, action, outcome, and time; do not log amount or note text.
- Report/export requested, if export is added.

### Suggested audit event fields

```text
_id
occurredAt
actorUserId       // nullable for unauthenticated events
action            // e.g. AUTH_LOGIN_SUCCESS, TRANSACTION_UPDATED
resourceType      // e.g. transaction, user, report
resourceId        // optional; use only if needed
result            // success or denied
requestId         // correlation ID, not a credential
metadata          // allowlisted, non-sensitive details only
```

Use append-only application behavior for audit events: normal users and ordinary app code should not update or delete old events. Restrict access to audit records to the server and designated administrators. Apply a retention period appropriate for the project and delete logs securely when that period expires.

### What must never be logged

- Passwords, password hashes, session cookies or IDs, reset tokens, authentication headers, database URLs, API keys, or encryption secrets.
- Transaction amounts, transaction notes, bank details, or complete request bodies.
- Raw user input without sanitization; newlines and control characters can forge log entries.

Use a request ID to connect related events. If session-level correlation is needed, use a salted hash rather than the raw session ID. Avoid storing full IP addresses unless there is a clear security need and a retention/privacy policy.

### Example structured log

```json
{
  "timestamp": "2026-12-18T10:30:00.000Z",
  "level": "info",
  "event": "TRANSACTION_CREATED",
  "requestId": "req_7f2a...",
  "actorUserId": "user_123",
  "resourceType": "transaction",
  "resourceId": "txn_456",
  "result": "success"
}
```

This example records that an action occurred without putting the expense amount or note into the log.

## 15. Logging implementation plan

1. Add a small structured logger on the server; use JSON output in production and readable output locally.
2. Add a request ID to each request and include it in errors and audit events.
3. Add a central error handler that records an event ID and safe technical context, while returning a generic error to the browser.
4. Create an audit-event service with an allowlist of event types and metadata fields.
5. Add audit writes for login/logout, permission failures, account changes, and transaction create/update/delete.
6. Configure log access, retention, alerting, and backups at the hosting provider; don't expose operational logs in the app UI.
7. Review logs to confirm secrets and financial values are absent.
