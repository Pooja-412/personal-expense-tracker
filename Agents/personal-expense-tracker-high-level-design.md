> **Earlier draft:** This document describes a separate React + Express architecture. The current repository uses the Next.js App Router modular monolith documented in `ARCHITECTURE.md` and `personal-expense-tracker-high-level-design-ssr-csr.md`. Retained for historical context only.

# High-Level Design (HLD)
## Personal Expense Tracker

**Version:** 1.0  
**Architecture choice:** Modular monolith  
**Technology:** React, Node.js, Express, MongoDB

## 1. Recommendation

Build one web application with a React frontend, one Express API, and one MongoDB database. Organize the API into modules such as authentication, transactions, reports, and administration, but deploy it as one backend application. This is a modular monolith.

This is the best starting design for a beginner project: it has fewer moving parts than microservices, makes authorization and deployment easier to understand, and can support a normal personal or small household tracker. Consider splitting services only if real usage, team size, or performance needs justify the extra operational work.

## 2. System context

```mermaid
flowchart LR
    U[User] -->|HTTPS| R[React web app]
    R -->|HTTPS JSON API, session cookie| A[Node.js / Express API]
    A -->|TLS, restricted DB credential| D[(MongoDB Atlas)]
    A -. optional email .-> E[Email provider]
```

The frontend never connects directly to MongoDB. It sends API requests to Express. The API validates each request, identifies the signed-in user, checks role and record ownership, and then reads or writes data.

## 3. Logical components

### React client

- Login, registration, dashboard, transaction list/form, and profile pages.
- Calls the backend API through one API-client module.
- Shows loading, validation, empty, and error states.
- May hide controls that the user cannot use, but is not trusted to enforce security.
- Does not store database credentials, password hashes, or long-lived authentication tokens.

### Express API

- **Routes:** define HTTP paths and methods.
- **Validation middleware:** checks body, path, and query parameters against allowlisted schemas.
- **Authentication middleware:** reads the session and loads the current user.
- **Authorization middleware:** checks app role and resource ownership.
- **Controllers:** translate HTTP requests into application actions and responses.
- **Services:** contain business rules such as monthly totals and transaction updates.
- **Models/repositories:** interact with MongoDB through Mongoose.
- **Error handler:** returns safe, consistent error responses without stack traces or database internals.

### MongoDB

- `users`: account identity, password hash, role, and timestamps.
- `transactions`: owner ID, income/expense type, amount, currency, category, date, note, and timestamps.
- `sessions`: server-side login sessions, if using MongoDB as the session store.
- `budgets`: optional later feature.

Use indexes around actual query patterns, starting with `{ userId: 1, date: -1 }` for transaction history and reports. Use a unique index on normalized user email.

## 4. Request flows

### Sign in

1. React sends email and password over HTTPS.
2. API validates the input and rate-limits repeated login attempts.
3. API finds the normalized email and compares the password with the stored bcrypt hash.
4. API creates or rotates a server-side session and sets a secure session cookie.
5. API returns only safe user fields, such as ID, email, and role.

### Read transactions

1. React requests `/api/transactions` with filters and pagination.
2. API validates the filters and requires a valid session.
3. API builds a query using the authenticated user's ID, never a client-provided owner ID.
4. API returns only the user's matching records and safe fields.

### Create or update a transaction

1. API validates the allowed fields and rejects unexpected fields.
2. API gets `userId` from the authenticated session.
3. For updates, the database lookup includes both transaction ID and owner ID.
4. Service applies business rules; model saves the document.
5. API returns the saved transaction, excluding internal or sensitive fields.

## 5. Security boundaries

```text
Untrusted browser
      │ HTTPS + session cookie + CSRF defense
      ▼
Express API boundary
  input validation
  authentication
  role checks
  ownership checks
  rate limiting / security headers
      │ least-privilege database credential + TLS
      ▼
MongoDB network boundary
```

Key design rules:

- Enforce all authorization on the API. React route guards are for usability only.
- Scope every transaction read/update/delete to the signed-in user's ID.
- Public registration may assign only the `USER` role. Role changes require protected administrative handling.
- Use server-side sessions in `HttpOnly`, `Secure` production cookies and an appropriate `SameSite` value. Protect state-changing cookie-authenticated requests against CSRF.
- Use Helmet, strict CORS, request validation, rate limiting, HTTPS, and safe error handling as layers of defense.
- Keep secrets on the backend and outside source control. Use a limited MongoDB database user and restrict network access.
- Do not log passwords, session IDs, connection strings, or financial notes.

## 6. Deployment design

For the first deployment:

- Serve the React build and API behind HTTPS. Prefer one public origin, with `/api` routed to Express, to simplify cookies and CORS.
- Run Express as a private application service; only the web entry point should be publicly reachable.
- Use MongoDB Atlas with TLS, a least-privilege database user, network restrictions, and backups.
- Store production secrets in the hosting platform's secret manager.
- Configure health checks, structured logs, error monitoring, and dependency update alerts.
- Keep development and production databases and credentials separate.

## 7. Availability, data, and performance

- Paginate transaction history; do not return every transaction at once.
- Filter reports by user and date range and use indexes aligned with those queries.
- Store monetary values as integer minor units (for example, paise) plus a currency code.
- Back up the database and periodically verify that a restore works.
- For a personal tracker, a single API instance and managed database are sufficient. Add caching, queues, replicas, or multiple API instances only when measured traffic or reliability needs call for them.

## 8. Growth path

1. **Initial:** single React app, modular Express API, MongoDB Atlas.
2. **Small user base:** add monitoring, stronger backup/restore procedures, and shared session storage if running multiple API instances.
3. **Shared household accounts:** add account and membership collections; enforce permissions within each account.
4. **Larger product:** separate services only around clear scaling or team boundaries, while preserving the same ownership and authorization rules.

## 9. Architecture decision record

**Decision:** Use a modular monolith.  
**Reason:** The app has a small number of related features and one main data domain. A single backend reduces deployment, networking, and security complexity.  
**Trade-off:** Modules are not independently deployed or scaled. This is acceptable until concrete usage or team needs show otherwise.

## 10. First implementation milestone

Deploy a working slice with registration, login, session handling, and transaction create/list. Verify that two users can use the same deployment and each sees only their own transactions. Then add editing/deletion, reports, and optional features.
