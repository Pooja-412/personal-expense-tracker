> **Earlier draft:** This document was written for a React + Express stack. The current repository uses Next.js App Router. Use `ARCHITECTURE.md`, `API_DESIGN.md`, and `personal-expense-tracker-high-level-design-ssr-csr.md` for current implementation decisions.

# Project Definition and Requirements (PDR)
## Personal Expense Tracker

**Version:** 1.0  
**Status:** Beginner project blueprint  
**Stack:** React, Node.js, Express, MongoDB

## 1. Purpose

Build a secure web application where users can record income and expenses, review monthly totals, and manage only the financial data they own. The React application calls a Node.js/Express API. The API validates requests, authenticates users, enforces permissions, and accesses MongoDB. The browser must never connect directly to MongoDB.

## 2. Goals and scope

### Initial release
- Register, sign in, sign out, and view the current account.
- Create, read, update, and delete personal transactions.
- Record income or expense, amount, currency, category, date, and optional note.
- View monthly income, expense, and net balance.
- Filter and paginate transaction history.
- Keep every user’s transactions private from other users.
- Provide role-checked admin endpoints for account administration, without granting admins transaction access by default.

### Later releases
- Budgets, charts, custom categories, CSV export, recurring entries, email verification, password reset, multi-factor authentication, and shared household accounts.

### Out of scope for the initial release
- Bank account connections, payment-card storage, financial advice, or automatic transaction imports.

## 3. Users, roles, and permissions

| Role | Permissions |
|---|---|
| `USER` | Manage their own profile and transactions; view their own reports. |
| `ADMIN` | Manage application accounts and settings. Financial record access is not included by default. |

Roles are assigned by the server. Public registration always creates a `USER`; a client must never be allowed to submit its own role. Authorization checks must run on the server for every protected request. Check both the user’s role and ownership of the requested record. OWASP distinguishes authentication (who signed in) from authorization (which actions and records are permitted): [OWASP Authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).

For shared accounts in a later release, add per-account roles such as `OWNER`, `EDITOR`, and `VIEWER`, with membership stored separately from the global app role.

## 4. Functional requirements

1. A visitor can register with a valid email and password, then sign in and out.
2. A signed-in user can create, list, view, edit, and delete their transactions.
3. The API derives `userId` from the authenticated session; it ignores any client-supplied owner ID.
4. Transactions can be filtered by date range, type, and category; list results are paginated.
5. Monthly reports include income, expenses, and net balance for the signed-in user only.
6. Invalid or unexpected input is rejected with a clear error response that does not reveal secrets or stack traces.
7. Admin-only endpoints reject normal users, and do not expose transaction contents unless separately and explicitly authorized.

## 5. Data requirements

### User document
`_id`, normalized unique `email`, `passwordHash`, `role`, optional `isEmailVerified`, `createdAt`, `updatedAt`.

### Transaction document
`_id`, `userId`, `type` (`income` or `expense`), `amountMinor` (integer smallest currency unit), `currency`, `category`, `date`, optional `note`, `createdAt`, `updatedAt`.

Store money as integer minor units (for example, ₹250.75 as 25075 paise) to avoid floating point rounding. Index transactions by `userId` and `date`; add indexes for common filters as query patterns become known. Never return `passwordHash` in API responses.

## 6. API outline

| Method and path | Purpose | Access |
|---|---|---|
| `POST /api/auth/register` | Create a user with the `USER` role | Public, rate limited |
| `POST /api/auth/login` | Verify credentials and start session | Public, rate limited |
| `POST /api/auth/logout` | Destroy current session | Signed in |
| `GET /api/auth/me` | Return safe current-user fields | Signed in |
| `GET /api/transactions` | List own transactions with filters/page | Signed in |
| `POST /api/transactions` | Create own transaction | Signed in |
| `GET /api/transactions/:id` | Read one owned transaction | Signed in + ownership |
| `PATCH /api/transactions/:id` | Update allowed fields on owned transaction | Signed in + ownership |
| `DELETE /api/transactions/:id` | Delete owned transaction | Signed in + ownership |
| `GET /api/reports/monthly` | Return own monthly totals | Signed in |
| `/api/admin/*` | Account administration | Signed in + `ADMIN` |

Use a consistent JSON error format. Do not return database internals, passwords, session IDs, or stack traces to clients.

## 7. Node.js packages and their purpose

Use a small set of maintained packages. Check current package documentation before installation and keep dependencies updated.

| Package | Use | Guidance |
|---|---|---|
| `express` | HTTP server and API routes | Keep route handlers small; put auth and validation in middleware. |
| `mongoose` | MongoDB connection, schemas, and queries | Define allowed fields and indexes; never pass raw request query objects to MongoDB. |
| `bcrypt` | Password hashing and comparison | Use async APIs and a work factor appropriate to production hardware; never save plaintext passwords. OWASP prefers Argon2id for new systems but recognizes bcrypt as an alternative when Argon2id is unavailable: [OWASP Password Storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). |
| `express-session` | Server-side login session | Use a persistent session store in production; do not use the default in-memory store for production. |
| `connect-mongo` | Store Express sessions in MongoDB | Use a dedicated collection and reasonable session expiration. |
| `helmet` | Set common HTTP security headers | Configure Content Security Policy for your app; Helmet is useful defense-in-depth, not a replacement for authorization or input validation. See [Express production security](https://expressjs.com/en/advanced/best-practice-security/). |
| `express-validator` | Validate and normalize Express route inputs | Apply allowlisted validation to every body, path, and query field. Build database updates explicitly from validated fields. |
| `express-rate-limit` | Limit repeated requests | Apply stricter limits to login, registration, and password reset. Configure a shared store when running multiple API instances. |
| `cors` | Control which browser origins may call the API | Allow only the deployed frontend origin; enable credentials only for that origin. Never combine credentials with a wildcard origin. |
| `dotenv` | Load local development environment variables | Do not commit `.env`; use the hosting provider’s secret manager in production. |
| `react-router-dom` | React page navigation | Frontend navigation is not an access-control boundary. |
| `react-hook-form` (optional) | Manage React forms | Helpful for form state; server-side validation remains mandatory. |

`validator` is the underlying string-validation library used by `express-validator`. For this project, use **`express-validator`** consistently rather than installing multiple overlapping validation systems. Do not add a Mongo sanitization package as a substitute for designing safe allowlisted queries and updates.

A CSRF protection middleware/token strategy is also required when using cookie sessions for state-changing requests. SameSite cookies are helpful but are not a complete CSRF defense in every deployment: [OWASP CSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).

## 8. Security requirements

- **Passwords:** hash with bcrypt using a maintained library and async methods; compare with the library’s verify function. Never log or return passwords. Consider Argon2id later if you want to follow OWASP’s preferred choice for a new application.
- **Sessions:** store sessions server-side; use a random session secret from a secret manager; set cookies `HttpOnly`, `Secure` in production, and `SameSite=Lax` as compatible with the deployment; rotate the session after login and destroy it at logout.
- **CSRF:** protect state-changing cookie-authenticated routes with a maintained CSRF strategy. SameSite alone is defense-in-depth.
- **Authorization:** every transaction query must be scoped to the signed-in user. Every admin route must check role on the server. Never trust role or owner IDs from React.
- **Input and NoSQL injection:** validate type, range, format, length, and allowed fields. Construct filters and updates from known fields. Do not accept client-supplied MongoDB operators or arbitrary query documents. See [OWASP NoSQL Security](https://cheatsheetseries.owasp.org/cheatsheets/NoSQL_Security_Cheat_Sheet.html).
- **Browser/API:** use HTTPS in production, Helmet security headers, strict CORS, request body size limits, and rate limits. React escapes ordinary text by default; avoid rendering user content with `dangerouslySetInnerHTML`.
- **Database:** keep MongoDB credentials only on the server; use a least-privilege database user, TLS, restricted network access, and backups. Do not open Atlas access to `0.0.0.0/0` unless there is a compelling managed-network reason and compensating controls. See [MongoDB Atlas IP access lists](https://www.mongodb.com/docs/atlas/security/ip-access-list/).
- **Secrets and logs:** keep secrets out of source control and frontend bundles. Do not log passwords, session IDs, connection strings, or transaction notes. Log security events without recording financial contents.
- **Operations:** update dependencies, use separate dev/production credentials, monitor errors, and periodically confirm backups can be restored.

No checklist guarantees perfect security. If this will hold real users’ financial records, have the finished deployment reviewed by an experienced security engineer before launch.

## 9. Suggested project structure

```text
expense-tracker/
  client/
    src/pages/
    src/components/
    src/api/
  server/
    src/config/
    src/models/
    src/routes/
    src/controllers/
    src/middleware/
    src/validators/
    src/services/
    app.js
    server.js
```

## 10. Implementation roadmap

1. Learn JavaScript basics, React components/forms, Express routes, MongoDB documents, and Git.
2. Build static React dashboard mockups with sample data.
3. Create Express server and health-check route; connect MongoDB from the server only.
4. Define user and transaction schemas and indexes.
5. Implement registration/login/logout, bcrypt hashing, and server-side sessions.
6. Implement authentication, role-check, request-validation, error-handling, and CSRF middleware.
7. Implement transaction create/list routes, with server-derived owner IDs.
8. Add read/update/delete routes and verify ownership on every operation.
9. Add reports, filters, and pagination, always scoped to the current user.
10. Connect React forms and pages to the API; add loading, empty, and error states.
11. Add admin pages only if needed; protect routes in both React UX and the API.
12. Deploy with HTTPS, production secrets, database network restrictions, backups, and updated dependencies.

## 11. Acceptance checklist

- Signed-out users cannot access private API routes.
- User A cannot read, update, or delete User B’s record by changing a URL ID or request body.
- A regular user cannot call admin routes or set their own role.
- Server rejects malformed amounts, invalid types/dates, excessive notes, and unexpected update fields.
- Monthly totals include only the current user’s transactions and calculate correctly.
- Login throttling, session logout, CSRF checks, and production cookie settings work.
- Database credentials are absent from the React build and Git repository.
- Production API uses HTTPS; database access is restricted; backup restoration has been checked.

## 12. First milestone

Complete this before adding charts or budgets: two separate users can sign in, create transactions, refresh the app, and see their own saved records, while neither user can access the other’s records.
