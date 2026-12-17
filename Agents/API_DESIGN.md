# API Design
## Personal Expense Tracker

**Version:** 1.0  
**Backend:** Next.js App Router Route Handlers and Server Actions on Node.js  
**Database:** MongoDB through server-only Mongoose services  
**API prefix:** `/api/v1`

## 1. API conventions

- Use JSON for request and response bodies unless an endpoint downloads a CSV file.
- Use ISO 8601 date strings with timezone information for timestamps. Represent month filters as `YYYY-MM`.
- Store amounts in integer minor units. For INR, ₹125.50 is `12550` paise.
- The server derives the current `userId` and role from the authenticated session. Never accept them as proof from the request body.
- Use consistent status codes and error responses.
- Validate body, query, and path inputs on the server. Reject unknown fields.
- Paginate lists. Set a maximum page size, for example 100.
- Route Handlers and Server Actions are security boundaries: authenticate and authorize inside each entry point, even if a page already checks access.

## 2. Authentication model

Use a server-managed session in a secure cookie. The browser sends the cookie automatically; React should not store a database credential, password, or long-lived bearer token.

Production cookie settings should include `HttpOnly`, `Secure`, an appropriate `SameSite` policy, and a narrow path/domain. Protect state-changing requests against CSRF. Rotate the session after login and destroy it at logout.

## 3. Endpoint catalog

### Authentication

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public, rate limited | Create a user with `USER` role |
| `POST` | `/api/v1/auth/login` | Public, rate limited | Verify credentials and start session |
| `POST` | `/api/v1/auth/logout` | Signed in + CSRF | End current session |
| `GET` | `/api/v1/auth/me` | Signed in | Return safe current-user fields |
| `POST` | `/api/v1/auth/forgot-password` | Public, rate limited | Request reset link; response must not reveal if email exists |
| `POST` | `/api/v1/auth/reset-password` | Public, rate limited | Use one-time reset token to set a new password |

### Transactions

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/v1/transactions` | Signed in | List own transactions with filters and pagination |
| `POST` | `/api/v1/transactions` | Signed in + CSRF | Create own transaction |
| `GET` | `/api/v1/transactions/:id` | Signed in + ownership | Read one own transaction |
| `PATCH` | `/api/v1/transactions/:id` | Signed in + ownership + CSRF | Update allowed fields on own transaction |
| `DELETE` | `/api/v1/transactions/:id` | Signed in + ownership + CSRF | Delete own transaction |

### Reports and categories

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/v1/reports/monthly?month=YYYY-MM` | Signed in | Return own monthly totals and category summaries |
| `GET` | `/api/v1/categories?type=EXPENSE` | Signed in | Return built-in and the current user's active categories |
| `POST` | `/api/v1/categories` | Signed in + CSRF | Create a custom category (later feature) |
| `PATCH` | `/api/v1/categories/:id` | Signed in + ownership + CSRF | Rename/archive own category (later) |

### Budgets (later feature)

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/v1/budgets?month=YYYY-MM` | Signed in | List own budgets |
| `POST` | `/api/v1/budgets` | Signed in + CSRF | Create a monthly category budget |
| `PATCH` | `/api/v1/budgets/:id` | Signed in + ownership + CSRF | Update own budget |
| `DELETE` | `/api/v1/budgets/:id` | Signed in + ownership + CSRF | Delete own budget |

### Admin

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/v1/admin/users` | `ADMIN` | Paginated user account list, no financial records |
| `PATCH` | `/api/v1/admin/users/:id/status` | `ADMIN` + CSRF | Disable/restore an account |
| `PATCH` | `/api/v1/admin/users/:id/role` | `ADMIN` + CSRF | Change role with audit event |

Do not provide a general admin endpoint to browse transaction details unless there is a defined business need and an explicit audit/privacy policy.

## 4. Transaction request and response examples

### Create transaction

`POST /api/v1/transactions`

Request:

```json
{
  "type": "EXPENSE",
  "amountMinor": 12500,
  "currency": "INR",
  "category": "Food",
  "transactionDate": "2026-12-18T00:00:00+05:30",
  "note": "Groceries"
}
```

The request must not include `userId`, `role`, or timestamps. The server assigns the owner from the session.

Response `201 Created`:

```json
{
  "data": {
    "id": "6762abcd1234abcd1234abcd",
    "type": "EXPENSE",
    "amountMinor": 12500,
    "currency": "INR",
    "category": "Food",
    "transactionDate": "2026-12-17T18:30:00.000Z",
    "note": "Groceries",
    "createdAt": "2026-12-18T10:30:00.000Z"
  }
}
```

The example date converts from India Standard Time to UTC. Choose and document one date-only behavior for transaction dates so reports group entries consistently by the user's timezone.

### List transactions

`GET /api/v1/transactions?month=2026-12&type=EXPENSE&category=Food&page=1&pageSize=25`

Response `200 OK`:

```json
{
  "data": [
    {
      "id": "6762abcd1234abcd1234abcd",
      "type": "EXPENSE",
      "amountMinor": 12500,
      "currency": "INR",
      "category": "Food",
      "transactionDate": "2026-12-17T18:30:00.000Z",
      "note": "Groceries"
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 25,
    "totalItems": 1,
    "totalPages": 1
  }
}
```

The server validates filters, then queries using the session user ID plus the filters. Do not pass user-provided MongoDB query objects through to Mongoose.

### Update transaction

`PATCH /api/v1/transactions/:id`

Request:

```json
{
  "category": "Household",
  "note": "Weekly groceries"
}
```

Only allow editable fields. The server must find the record using both the requested ID and authenticated user's ID. Ignore or reject fields such as `userId`, `_id`, `createdAt`, and `role`.

## 5. Monthly report response

`GET /api/v1/reports/monthly?month=2026-12`

Response `200 OK`:

```json
{
  "data": {
    "month": "2026-12",
    "currency": "INR",
    "incomeMinor": 3000000,
    "expenseMinor": 1250000,
    "netMinor": 1750000,
    "expenseByCategory": [
      { "category": "Food", "amountMinor": 500000 },
      { "category": "Transport", "amountMinor": 120000 }
    ]
  }
}
```

Every aggregation pipeline begins with a filter for the current user's ID and the requested month. Never calculate global totals for an ordinary user.

## 6. Validation rules

- `type`: exactly `INCOME` or `EXPENSE`.
- `amountMinor`: positive safe integer with an application-defined maximum.
- `currency`: allowed currency code; start with `INR` if the project uses one currency.
- `category`: required, length-limited, and available to that user or built in.
- `transactionDate`: valid date within a reasonable allowed range.
- `note`: optional, length-limited plain text.
- `month`: exact `YYYY-MM` format and valid month.
- `page`: positive integer; `pageSize`: positive integer capped at 100.
- Unknown fields and MongoDB operators supplied by a client are rejected.

Validation is performed on the server even if React also validates fields for usability.

## 7. Authorization rules

- Public routes: register, login, forgot password, reset password.
- Signed-in routes: profile, transactions, reports, categories, budgets.
- Ownership routes: include both `resourceId` and `session.userId` in the database query.
- Admin routes: require the authenticated user's server-side role to equal `ADMIN`.
- Registration always creates `USER`; never accept role from the client.
- Failed ownership checks should not disclose another user's record. Return a generic `404` for a resource that is not found within the current user's scope.

## 8. Error format and status codes

Use a consistent response structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please check the submitted fields.",
    "requestId": "req_7f2a...",
    "fieldErrors": {
      "amountMinor": "Enter a positive amount."
    }
  }
}
```

Common statuses:

| Status | Use |
|---|---|
| `200` | Successful read or update |
| `201` | Resource created |
| `204` | Successful delete/logout with no body |
| `400` | Invalid input or malformed request |
| `401` | Authentication required or invalid session |
| `403` | Authenticated but role is insufficient |
| `404` | Resource unavailable within user's scope |
| `409` | Duplicate email or conflicting resource |
| `429` | Rate limit reached |
| `500` | Unexpected server error; return generic message |

Never return stack traces, database errors, secrets, or whether an email exists during password reset.

## 9. Logging requirements

Log request ID, event type, result, route, and safe user/resource identifiers where needed. Audit login/logout, denied access, account/role changes, and transaction create/update/delete. Do not log passwords, cookies, session IDs, reset tokens, full request bodies, transaction amounts, or notes.

## 10. Example route implementation responsibilities

For each Route Handler or Server Action:

1. Parse and validate input.
2. Read and validate the session.
3. Check role and ownership.
4. Call a server-only service function.
5. Map database output to a safe response shape.
6. Write an audit event for security-relevant actions.
7. Return a consistent response and request ID.

## 11. Initial implementation order

1. `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, and `GET /auth/me`.
2. `POST /transactions` and `GET /transactions` with user scoping and pagination.
3. `PATCH` and `DELETE` transaction routes with ownership checks.
4. Monthly report endpoint.
5. Categories and budgets.
6. Admin account endpoints, audit events, password reset, and email verification.
