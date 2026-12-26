#!/bin/sh
# Applies each file of supabase/migrations once, then the demo data, then the
# hourly reminder job. Docker Compose runs it before the app starts.
set -eu
export PGOPTIONS="--client-min-messages=warning"

psql -qv ON_ERROR_STOP=1 <<'SQL'
CREATE SCHEMA IF NOT EXISTS local_setup;
CREATE TABLE IF NOT EXISTS local_setup.applied (file text PRIMARY KEY);
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    CREATE PUBLICATION supabase_realtime;
  END IF;
END $$;
SQL

apply() {
  if [ -z "$(psql -tAc "SELECT 1 FROM local_setup.applied WHERE file = '$1'")" ]; then
    psql -q -v ON_ERROR_STOP=1 --single-transaction -f "/supabase/$1" \
      -c "INSERT INTO local_setup.applied VALUES ('$1')" > /dev/null
    echo "applied $1"
  fi
}

for path in /supabase/migrations/*.sql; do
  apply "migrations/$(basename "$path")"
done
if [ -n "$DEMO_DATA" ]; then apply seed.sql; fi

# Every hour the app emails people whose deadline is less than 24 hours away.
psql -qv ON_ERROR_STOP=1 -v auth="Bearer $SERVICE_ROLE_KEY" > /dev/null <<'SQL'
SELECT cron.schedule('deadline-notifications', '0 * * * *', format(
  'SELECT net.http_post(url := %L, headers := jsonb_build_object(%L, %L))',
  'http://app:3000/api/send-deadline-emails', 'Authorization', :'auth'
));
SQL
echo "database is ready"
