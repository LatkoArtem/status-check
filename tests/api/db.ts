/**
 * Stands in for src/server/db in the tests (see "paths" in tests/tsconfig.json).
 * PGlite is PostgreSQL compiled to WebAssembly: it runs the real migrations
 * without Docker. What Supabase adds to a database (auth, pg_cron) is replaced
 * by the few lines of SQL below.
 */
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { uuid_ossp } from "@electric-sql/pglite/contrib/uuid_ossp";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "~/server/db/schema";

const SUPABASE_STUB = `
  CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
  GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;

  CREATE SCHEMA auth;
  GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
  CREATE TABLE auth.users (id uuid PRIMARY KEY, email text, raw_user_meta_data jsonb);
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
    $$ SELECT current_setting('request.jwt.claim.sub', true)::uuid $$;

  CREATE SCHEMA cron;
  CREATE TABLE cron.job (jobname text PRIMARY KEY, schedule text, command text);
  CREATE FUNCTION cron.schedule(text, text, text) RETURNS void LANGUAGE sql AS
    $$ INSERT INTO cron.job VALUES ($1, $2, $3) $$;

  CREATE PUBLICATION supabase_realtime;
`;

export const pg = await PGlite.create({ extensions: { uuid_ossp } });
await pg.exec(SUPABASE_STUB);
const migrations = new URL("../../supabase/migrations/", import.meta.url);
for (const file of readdirSync(migrations).sort()) {
  const sql = readFileSync(new URL(file, migrations), "utf8");
  await pg.exec(sql.replace(/CREATE EXTENSION .*"pg_(cron|net)";/g, ""));
}

export const db = drizzle(pg, { schema });
