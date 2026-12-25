-- The policy "profiles_update_own" lets people edit their own row, and the row
-- includes `role`. Anyone with an account could call the Supabase REST API and
-- make themselves an admin. Row level security cannot limit columns, so the
-- column privileges do it. The app changes roles through its own server.
REVOKE INSERT, UPDATE, DELETE ON public.profiles FROM anon, authenticated;
GRANT UPDATE (name, avatar_url) ON public.profiles TO authenticated;
