<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Project instructions

This repository is the Personal Expense Tracker starter, built as a Next.js App Router application on Node.js with MongoDB through server-only Mongoose code. Read `Agents/README.md` and the relevant design documents before changing application behavior.

- Treat `Agents/ARCHITECTURE.md`, `Agents/API_DESIGN.md`, and `Agents/DATABASE_DESIGN.md` as the current architecture references. The SSR/CSR design document describes the rendering approach.
- The older PDR and Express high-level design are retained for context; they describe an earlier React plus Express proposal. Do not add a separate Express server unless the user asks for it.
- Keep database access, session secrets, password hashes, and authorization in server-only modules. Never connect to MongoDB from a Client Component.
- Validate all untrusted request input on the server. Use explicit allowlists for filters and updates, and enforce authentication, role, and record ownership in every Route Handler and Server Action.
- Derive transaction ownership from the verified session. Store money as integer minor units and never return password hashes.
- The current screens are placeholders. Do not present authentication or transaction persistence as implemented until the server-side features exist.
