/**
 * Stands in for src/server/db in the browser demo (see next.config.ts): PostgreSQL
 * compiled to WebAssembly, with the real migrations and the demo data. It lives in
 * the memory of the tab, so a reload brings the first data back.
 */
import { PGlite } from "@electric-sql/pglite";
import { uuid_ossp } from "@electric-sql/pglite/contrib/uuid_ossp";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "~/server/db/schema";
import stub from "./supabase-stub.sql";
import initial from "../../supabase/migrations/20260101000000_initial_schema.sql";
import protectRole from "../../supabase/migrations/20261226000000_protect_profile_role.sql";
import hideEmails from "../../supabase/migrations/20261229000000_hide_emails.sql";
import seed from "../../supabase/seed.sql";

const pg = await PGlite.create({ extensions: { uuid_ossp } });
for (const sql of [stub, initial, protectRole, hideEmails, seed]) {
  await pg.exec(sql.replace(/CREATE EXTENSION .*"pg_(cron|net)";/g, ""));
}

// The job that pg_cron runs on a server.
const expire = () =>
  pg.exec(`DO $$ BEGIN EXECUTE (SELECT command FROM cron.job WHERE jobname = 'auto-expire-commitments'); END $$`);
await expire();
setInterval(() => void expire(), 60_000);

export const db = drizzle(pg, { schema });
