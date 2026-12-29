/**
 * Stands in for src/server/db in the tests (see "paths" in tests/tsconfig.json).
 * PGlite is PostgreSQL compiled to WebAssembly: it runs the real migrations
 * without Docker. What Supabase adds to a database (auth, pg_cron) is replaced
 * by src/demo/supabase-stub.sql.
 */
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { uuid_ossp } from "@electric-sql/pglite/contrib/uuid_ossp";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "~/server/db/schema";

export const pg = await PGlite.create({ extensions: { uuid_ossp } });
await pg.exec(
  readFileSync(new URL("../../src/demo/supabase-stub.sql", import.meta.url), "utf8"),
);
const migrations = new URL("../../supabase/migrations/", import.meta.url);
for (const file of readdirSync(migrations).sort()) {
  const sql = readFileSync(new URL(file, migrations), "utf8");
  await pg.exec(sql.replace(/CREATE EXTENSION .*"pg_(cron|net)";/g, ""));
}

export const db = drizzle(pg, { schema });
