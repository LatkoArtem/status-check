-- Everyone who had signed in could read the email address of every person
-- through the Supabase REST API: the policy "profiles_select_authenticated"
-- opens all rows, and row level security cannot limit columns. The column
-- privileges below leave out `email`. The app needs no change: it reads
-- addresses on its own server and shows them only to admins.
REVOKE SELECT ON public.profiles FROM anon, authenticated;
GRANT SELECT (id, name, role, avatar_url, created_at) ON public.profiles TO authenticated;
