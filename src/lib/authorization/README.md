# Authorization

Every protected Route Handler and Server Action must require a server-verified session. Scope transaction reads and writes by both record ID and session user ID. Never accept an owner ID or role from request input. Admin account access does not grant access to financial records.
