# Project instructions

This repository is the Personal Expense Tracker starter, built as a Next.js App Router application on Node.js with MongoDB through server-only Mongoose code. Read this folder's `README.md` and the relevant design documents before changing application behavior.

- Treat `ARCHITECTURE.md`, `API_DESIGN.md`, and `DATABASE_DESIGN.md` as the current architecture references. The SSR/CSR design document describes the rendering approach.
- The older PDR and Express high-level design are retained for context; they describe an earlier React plus Express proposal. Do not add a separate Express server unless the user asks for it.
- Keep database access, session secrets, password hashes, and authorization in server-only modules. Never connect to MongoDB from a Client Component.
- Validate all untrusted request input on the server. Use explicit allowlists for filters and updates, and enforce authentication, role, and record ownership in every Route Handler and Server Action.
- Derive transaction ownership from the verified session. Store money as integer minor units and never return password hashes.
- The current screens are placeholders. Do not present authentication or transaction persistence as implemented until the server-side features exist.
