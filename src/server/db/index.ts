import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL!;
// Hosted Supabase needs TLS. The database of docker-compose.yml ("db") and one
// on this computer speak plain TCP.
const isLocal = /@(db|localhost|127\.0\.0\.1)[:/]/.test(connectionString ?? "");
const client = postgres(connectionString, {
  prepare: false,
  max: 5,
  idle_timeout: 20,
  connect_timeout: 10,
  ...(!isLocal && { ssl: "require" }),
});
export const db = drizzle(client, { schema });
