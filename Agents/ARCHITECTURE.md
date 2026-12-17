# Personal Expense Tracker Architecture

## 1. Purpose

This file describes the architecture for the Personal Expense Tracker: a web app for managing personal income and expenses with private user accounts, monthly reports, and role-based access.

## 2. Architecture decision

Use a **modular monolith** built with **Next.js App Router (React running on Node.js)** and **MongoDB Atlas**.

Next.js provides server-rendered pages, browser-interactive components, and server-side endpoints in one application. This avoids operating a separate Express API for the first version. If a course or requirement specifically mandates Express, it can be added as a separate API service, but that adds deployment, session, and CORS complexity.

## 3. System context

```mermaid
flowchart LR
    Person[User] -->|HTTPS, session cookie| Web[Next.js app on Node.js]
    Web --> Pages[Server-rendered pages]
    Browser[Client React components] -->|Server Action or Route Handler| Web
    Pages --> Services[Server-only services]
    Web --> Services
    Services --> Auth[Authentication and authorization]
    Services --> Data[Data access layer / Mongoose]
    Data -->|TLS, restricted database user| DB[(MongoDB Atlas)]
    Web -. optional .-> Email[Email provider for verification and password reset]
    Web --> Logs[Structured logs and audit events]
```

The browser never connects directly to MongoDB. Database credentials, password hashes, session secrets, and authorization decisions stay on the server.

## 4. Rendering model: SSR and CSR

### Server-side rendering (SSR)

The server receives a page request, checks the user's session, loads that user's data, and renders HTML before sending it to the browser. Use this for the initial dashboard, transaction history, and account pages. Private pages must be dynamically rendered for the signed-in user and must not be publicly cached or shared between users.

### Client-side rendering (CSR)

The browser runs React for the interactive parts after the page loads. Use Client Components for transaction forms, month/category filters, pagination controls, dialogs, and interactive charts. Mark only components that need state, event handlers, effects, or browser APIs with `'use client'`.

### Combined experience

1. Browser requests a page with its session cookie.
2. Next.js checks authentication and loads user-scoped data on the server.
3. Server Components render the first page view as HTML.
4. The browser displays it and hydrates Client Components so controls become interactive.
5. A form submission or filter request reaches a Server Action or Route Handler.
6. Server code validates and authorizes the operation, accesses MongoDB, and returns an updated result.

## 5. Application modules

```text
src/
  app/
    (public)/login/page.tsx
    (public)/register/page.tsx
    (private)/dashboard/page.tsx
    (private)/transactions/page.tsx
    (private)/settings/page.tsx
    api/transactions/route.ts       # HTTP endpoints when needed
    actions/transactions.ts         # server-side form mutations
  components/
    transaction-form.tsx            # Client Component
    transaction-filters.tsx         # Client Component
    spending-chart.tsx              # Client Component
  lib/
    auth/                            # server-only session/password helpers
    authorization/                   # role and ownership checks
    db/                              # MongoDB connection and Mongoose models
    services/                        # business rules and data access
    validation/                      # request schemas
    logging/                         # structured logger and audit events
```

Keep data access in server-only modules. Page components, Server Actions, and Route Handlers should call the same service functions so that ownership rules are consistent.

## 6. Core features

### Initial release
- Registration, sign-in, sign-out, and profile settings.
- Add, view, edit, and delete income and expense transactions.
- Category, date, currency, and optional note for each transaction.
- Dashboard with monthly income, expenses, and net balance.
- Search, filtering, sorting, and pagination.
- Admin account-management functions with no default access to transaction contents.
- Operational logging and security audit events.

### Later additions
Budgets by category, charts, recurring entries, CSV export, email verification, password reset, multi-factor authentication, and shared household accounts.

## 7. Roles and authorization

| Role | Permissions |
|---|---|
| `USER` | Manage their own profile and transactions; view their own reports. |
| `ADMIN` | Manage app accounts and settings; financial record access is not granted by default. |

Public registration always assigns `USER`. Role changes require a protected server-side administrative action.

Every sensitive server operation checks both the role and record ownership. A transaction lookup must use both IDs:

```js
const transaction = await Transaction.findOne({
  _id: transactionId,
  userId: session.userId
});
```

Never trust a `userId` or `role` submitted by the browser. Client-side route guards and hidden buttons improve usability but do not enforce security.

## 8. Data model

### User

```text
_id
email                 // normalized, unique
passwordHash
role                  // USER or ADMIN
isEmailVerified       // optional
createdAt
updatedAt
```

### Transaction

```text
_id
userId                // set by server from session
 type                 // income or expense
amountMinor           // integer in minor currency units
currency              // e.g. INR
category
date
note                  // optional
createdAt
updatedAt
```

### AuditEvent

```text
_id
occurredAt
actorUserId           // nullable for unauthenticated events
action                // e.g. AUTH_LOGIN_SUCCESS
resourceType          // e.g. transaction or user
resourceId            // optional
result                // success or denied
requestId
metadata              // allowlisted non-sensitive fields only
```

A later release may add `Budget`, `Account`, and `AccountMember` collections. Store money as integer minor units (for example, ₹250.75 as 25075 paise). Create a unique index on normalized email and a transaction index on `{ userId: 1, date: -1 }`.

## 9. Request and data flows

### Sign-in

1. Validate email and password on the server.
2. Rate-limit repeated attempts.
3. Find the user by normalized email and compare the password to the bcrypt hash.
4. Create or rotate a server-side session and set a secure cookie.
5. Return only safe user fields; never return the password hash.

### List transactions

1. Authenticate the request from the session.
2. Validate date, category, type, and pagination filters.
3. Add the session user's ID to the MongoDB query.
4. Return only that user's matching records.

### Create or update transaction

1. Validate an allowlist of fields and reject unexpected values.
2. Set the owner ID from the verified session.
3. For update/delete, look up the record by both transaction ID and owner ID.
4. Apply business rules in a service, save the record, and return safe response fields.

## 10. API surface

Use Route Handlers for HTTP endpoints that the browser or another client needs. Server Actions can handle app form mutations. Both are public entry points from a security perspective and must validate input and check authentication, role, and ownership.

```text
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/logout
GET    /api/auth/me
GET    /api/transactions
POST   /api/transactions
GET    /api/transactions/:id
PATCH  /api/transactions/:id
DELETE /api/transactions/:id
GET    /api/reports/monthly
GET    /api/admin/users              // admin only
PATCH  /api/admin/users/:id/role     // admin only
```

## 11. Security design

- Hash passwords with bcrypt using async APIs; never store plaintext passwords.
- Use server-side session handling and `HttpOnly`, `Secure` production cookies with an appropriate `SameSite` policy.
- Rotate the session after login and invalidate it on logout.
- Protect state-changing cookie-authenticated requests against CSRF.
- Validate every request on the server; construct MongoDB filters and updates from allowlisted values.
- Avoid NoSQL injection by rejecting arbitrary query objects and MongoDB operators from client input.
- Apply rate limits to login, registration, and password reset.
- Configure HTTPS, security headers, and strict origin policies.
- Keep MongoDB credentials in server-only environment variables, use a least-privilege database user, and restrict network access.
- Never pass secrets, session IDs, password hashes, or database objects to Client Components.
- Do not publicly cache or statically share authenticated financial pages.

## 12. Logging and audit

Use two kinds of logs:

- **Operational logs:** app startup, database failures, request errors, performance/availability signals.
- **Audit events:** logins/logouts, denied access, profile or role changes, and transaction create/update/delete actions.

For transaction audit events, record actor ID, transaction ID, event, result, request ID, and time. Do not record amount, note text, full request bodies, passwords, password hashes, reset tokens, cookies, session IDs, database URLs, or API keys. Use a request ID to connect related logs. Restrict log access and define retention. Next.js provides instrumentation hooks for integrating logging and monitoring tools; see [Next.js Instrumentation](https://nextjs.org/docs/app/guides/instrumentation) and [OWASP Logging guidance](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).

## 13. Deployment topology

- Deploy the Next.js app on a Node.js-compatible host and serve it over HTTPS.
- Keep the MongoDB cluster private and reachable only by the app service where supported.
- Put credentials and session secrets in the host's secret manager.
- Use separate development and production databases.
- Enable MongoDB backups and periodically confirm restore works.
- Enable safe error monitoring and log retention; never expose operational logs in the user interface.

## 14. Quality attributes

- **Privacy:** each account sees only its own financial data.
- **Security:** server-side validation and authorization on every operation.
- **Performance:** paginate lists and index user/date queries.
- **Usability:** dashboard has clear totals, filters, and responsive forms.
- **Maintainability:** feature modules share services and validation rules.
- **Availability:** backups and monitoring support recovery from failures.

## 15. Initial delivery milestone

Two separate users can sign in, create and view transactions, and see their own SSR-rendered dashboard. Client-side forms and filters work after hydration. Requests cannot read or modify another user's records, and audit logs record important actions without financial details.
