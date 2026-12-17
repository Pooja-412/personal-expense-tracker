# Personal Expense Tracker

A starter scaffold for a Next.js App Router application with MongoDB through Mongoose. The pages and API are placeholders: authentication, session handling, database models, transaction persistence, and reports still need implementation. Do not put real financial data into this scaffold yet.

## Requirements

- Node.js 20.9 or newer
- MongoDB connection string when database work is added

## Run locally

```sh
npm install
npm run dev
```

Open <http://localhost:3000>. The starter includes dashboard, transaction, sign-in, and registration screens. The health check is available at `/api/v1/health`.

Copy `.env.example` to `.env.local` and add server-only values when implementing database access and authentication. Never commit `.env.local`.

## Structure

```text
src/
  app/
    (auth)/                 Login and registration pages
    (main)/                 Dashboard and transaction pages
    api/v1/                 Versioned Route Handlers
  components/
    layout/                 Shared navigation and shell
    transactions/           Transaction form UI
  lib/
    auth/                   Session and password helpers (server-only)
    authorization/          Role and record-ownership rules
    db/                     MongoDB connection
    logging/                Operational logger and audit event writer
    services/               Business logic and database operations
    validation/             Request validation schemas
  models/                   Mongoose model guidance
  types/                    Shared TypeScript types
```

## Security baseline for implementation

- Load private pages and data on the server after verifying the session.
- Validate every request body, path, and query; use explicit allowlists for database filters and updates.
- Derive the transaction owner from the verified session and enforce ownership on every operation.
- Use CSRF protection for state-changing cookie-authenticated requests, strict cookie settings, and rate limits for authentication.
- Store amounts as integer minor units and never return password hashes.
- Keep database credentials and session secrets on the server.

The architecture, API, database, product, and UI design documents live in [`Agents/`](./Agents/README.md). Current Next.js architecture documents take precedence over the retained legacy Express drafts.
