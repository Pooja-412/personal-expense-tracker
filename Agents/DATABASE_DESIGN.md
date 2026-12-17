# Database Design
## Personal Expense Tracker

## 1. Design goals

- Each user can access only their own financial records.
- Store money without floating-point rounding errors.
- Support transaction history, monthly totals, categories, budgets, and audit events.
- Keep authentication secrets and application data separate from public API responses.

MongoDB stores BSON documents. Use Mongoose schemas for application-level structure and MongoDB indexes for uniqueness and common query patterns.

## 2. Collections at a glance

| Collection | Purpose | Release |
|---|---|---|
| `users` | Account identity, password hash, global role | MVP |
| `transactions` | Income and expense records | MVP |
| `categories` | User's custom categories; built-in categories may be static configuration | Later or MVP if needed |
| `budgets` | Monthly spending limits | Later |
| `sessions` | Server-side login sessions when using a Mongo session store | Auth setup |
| `auditEvents` | Security and account/data activity history | Recommended |

## 3. Relationships

```mermaid
erDiagram
    USER ||--o{ TRANSACTION : owns
    USER ||--o{ CATEGORY : creates
    USER ||--o{ BUDGET : sets
    USER ||--o{ AUDIT_EVENT : performs
    USER ||--o{ SESSION : has
    CATEGORY ||--o{ TRANSACTION : classifies
```

A transaction stores `userId` as its owner. A category may be a built-in system value or a custom category owned by a user. Budgets belong to a user and a month/category. Audit events refer to an actor and optionally a resource.

For a first version, categories can be a controlled enum/config list and `Transaction.category` can be a string. Add a separate `categories` collection when users need to create, rename, or archive their own categories.

## 4. Collection designs

### `users`

```js
{
  _id: ObjectId,
  email: "person@example.com",        // normalized lowercase, unique
  passwordHash: "...",               // bcrypt hash only
  role: "USER",                      // USER or ADMIN
  isEmailVerified: false,
  status: "ACTIVE",                  // ACTIVE or DISABLED
  createdAt: Date,
  updatedAt: Date
}
```

Rules:
- Never store plaintext passwords.
- Never return `passwordHash` in API responses.
- Public registration always creates `role: USER`; role changes are a protected admin operation.
- Normalize email before storing and looking it up.

### `transactions`

```js
{
  _id: ObjectId,
  userId: ObjectId,                   // owner; assigned from authenticated session
  type: "EXPENSE",                   // EXPENSE or INCOME
  amountMinor: 1250,                  // integer paise/cents, positive
  currency: "INR",
  category: "Food",
  transactionDate: Date,              // date the money was received/spent
  note: "Lunch",                      // optional, length limited
  createdAt: Date,
  updatedAt: Date
}
```

Rules:
- Use integer minor units: ₹12.50 becomes `1250` paise. Keep `amountMinor` positive; `type` indicates whether it is income or expense.
- Use a separate `transactionDate` and timestamps. Store actual timestamps in UTC and define one consistent rule for interpreting date-only entries in the user's timezone.
- The server sets `userId`; ignore or reject a client-supplied `userId`.
- Do not embed all transactions in a user document. A growing transaction history would make the user document large and make paging harder.

### `categories` (custom categories)

```js
{
  _id: ObjectId,
  userId: ObjectId,                   // owner of custom category
  name: "Groceries",
  type: "EXPENSE",                   // EXPENSE or INCOME
  isArchived: false,
  createdAt: Date,
  updatedAt: Date
}
```

Suggested unique index: `{ userId: 1, name: 1, type: 1 }`.

Use a controlled list for built-in categories, or add a `scope: SYSTEM | USER` field if built-in and custom categories share this collection. Do not allow a user to select another user's category.

### `budgets` (later feature)

```js
{
  _id: ObjectId,
  userId: ObjectId,
  category: "Food",
  month: "2026-12",                   // canonical year-month
  limitMinor: 2500000,                // e.g. ₹25,000.00 in paise
  currency: "INR",
  createdAt: Date,
  updatedAt: Date
}
```

Suggested unique index: `{ userId: 1, month: 1, category: 1, currency: 1 }` so each user has one budget per category/month/currency.

### `sessions`

If using a MongoDB-backed server-side session store, let the session library manage its collection and expiration fields. Do not build a custom session format unless needed. Session values are authentication credentials: restrict database access and never log raw session IDs or cookie values.

### `auditEvents`

```js
{
  _id: ObjectId,
  occurredAt: Date,
  actorUserId: ObjectId,              // null for anonymous activity if appropriate
  action: "TRANSACTION_UPDATED",
  resourceType: "transaction",
  resourceId: ObjectId,
  result: "SUCCESS",                  // SUCCESS or DENIED
  requestId: "req_...",              // correlation ID, not a secret
  metadata: { changedFields: ["category"] }
}
```

Audit events should record action, actor, result, resource ID, and time. Do not store transaction amounts or notes, passwords, tokens, cookies, database URLs, or full request bodies. Restrict access to the application server and authorized administrators; consider a retention policy. Normal app flows should append events instead of editing old ones.

## 5. Indexes

Create indexes to support real queries and uniqueness:

```js
// users
{ email: 1 }                                    // unique

// transactions
{ userId: 1, transactionDate: -1, _id: -1 }     // history paging
{ userId: 1, type: 1, transactionDate: -1 }     // type/date filters
{ userId: 1, category: 1, transactionDate: -1 } // category/date filters

// categories
{ userId: 1, name: 1, type: 1 }                 // unique for custom categories

// budgets
{ userId: 1, month: 1, category: 1, currency: 1 } // unique

// auditEvents
{ actorUserId: 1, occurredAt: -1 }
{ resourceType: 1, resourceId: 1, occurredAt: -1 }
```

Do not add every possible index automatically: indexes consume storage and slow writes. Add them for the filters and sort orders the app actually uses. If audit records have a retention period, a TTL index may be used only after confirming the retention policy and MongoDB behavior.

## 6. Core queries

### Read a user's transaction page

```js
Transaction.find({ userId: session.userId })
  .sort({ transactionDate: -1, _id: -1 })
  .limit(pageSize);
```

For each filter, add a server-validated field while retaining the owner constraint:

```js
const filter = { userId: session.userId };
if (type) filter.type = validatedType;
if (category) filter.category = validatedCategory;
if (from || to) filter.transactionDate = validatedDateRange;
```

Avoid accepting MongoDB query objects directly from the browser.

### Read, update, or delete one transaction

```js
Transaction.findOne({ _id: transactionId, userId: session.userId });
```

Use the same owner-scoped filter for update and delete. A missing match should not reveal whether another user's record exists.

### Monthly totals

Aggregate only records for the authenticated user and date range. Sum `amountMinor` separately for `INCOME` and `EXPENSE`; net balance is income minus expenses. The API must scope the aggregation pipeline to `userId` before grouping.

## 7. Data validation and integrity

Validate at the API boundary and reinforce important constraints in the Mongoose schema:
- `type` is exactly `INCOME` or `EXPENSE`.
- `amountMinor` is a positive safe integer within an application-defined maximum.
- `currency` comes from an allowed list for the current release.
- `transactionDate` is valid and within an allowed range.
- `category` and `note` have maximum lengths.
- `userId` is a valid database ID and is set by trusted server code.
- Unknown update fields are rejected.

Use Mongoose validation for application behavior and MongoDB schema validation where appropriate as an additional data-integrity layer. Validation does not replace authorization.

## 8. Data access and privacy rules

- All reads and writes go through server-side services.
- Every private record query is scoped by the authenticated `userId`.
- Use projections or response mappers to return only fields needed by the UI.
- Never send `passwordHash`, session documents, or audit internals to ordinary users.
- Do not use `userId` received from React to decide ownership.
- Keep database credentials on the server and grant the app database user only required permissions.

## 9. Recommended MVP schema

Start with only:
1. `users`
2. `transactions`
3. Session collection managed by the session library
4. `auditEvents` for security/account activity

Use static categories at first. Add custom categories and budgets only when their corresponding screens and rules are ready. This keeps the first database implementation focused while preserving a path for new features.
