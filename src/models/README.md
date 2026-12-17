# Models

- `user.ts` defines normalized unique email, password hash, server-assigned role, verification state, and account status. `passwordHash` is excluded from ordinary queries.
- `transaction.ts` defines user-owned income and expense records, integer minor-unit amounts, ISO currency codes, categories, dates, and optional notes.

The transaction indexes support an owner's date-sorted history and type/date filters. All queries must still explicitly scope records to the authenticated user's ID. Validate inputs at the API boundary as well as in the Mongoose schema.
