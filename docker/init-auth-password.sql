-- GoTrue signs in as supabase_auth_admin with the password from docker-compose.yml.
\set pgpass `echo "$POSTGRES_PASSWORD"`
ALTER USER supabase_auth_admin WITH PASSWORD :'pgpass';
