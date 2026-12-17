# Database

`mongoose.ts` is the server-only MongoDB connector. It caches the Mongoose connection and pending connection promise during local hot reload, and reads `MONGODB_URI` from the server environment. `src/models/` contains the User and Transaction schemas.

Never connect to MongoDB from a Client Component. Provide a local MongoDB URI in `.env.local` before calling `connectToDatabase()` from an API or server service. The current UI does not read or write database records yet.
