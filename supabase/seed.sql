-- Demo data: an invented team, its projects and commitments.
-- FOR LOCAL USE ONLY. The password of every account is public: demo-password
-- Docker Compose loads this file into a new database unless DEMO_DATA is empty.

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM auth.users) THEN
    RAISE EXCEPTION 'Demo data goes into an empty database only, and this one has users';
  END IF;
END $$;

-- The trigger on auth.users creates the matching rows in public.profiles.
WITH people (id, email, name) AS (
  VALUES
    ('a0000000-0000-4000-8000-000000000001'::uuid, 'admin@demo.example',  'Olena Koval'),
    ('a0000000-0000-4000-8000-000000000002'::uuid, 'member@demo.example', 'Marko Bondar'),
    ('a0000000-0000-4000-8000-000000000003'::uuid, 'iryna@demo.example',  'Iryna Shevchuk'),
    ('a0000000-0000-4000-8000-000000000004'::uuid, 'taras@demo.example',  'Taras Melnyk')
), new_users AS (
  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  )
  SELECT
    '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated',
    email, extensions.crypt('demo-password', extensions.gen_salt('bf')), NOW(),
    '{"provider": "email", "providers": ["email"]}', jsonb_build_object('name', name),
    NOW(), NOW(), '', '', '', ''
  FROM people
  RETURNING id, email
)
INSERT INTO auth.identities (
  id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
)
SELECT
  gen_random_uuid(), id::text, id, jsonb_build_object('sub', id::text, 'email', email),
  'email', NOW(), NOW(), NOW()
FROM new_users;

UPDATE public.profiles SET role = 'admin' WHERE email = 'admin@demo.example';

INSERT INTO public.projects (id, name, description, color, created_by) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'Mobile app',      'Second release of the client app',  '#3B82F6', 'a0000000-0000-4000-8000-000000000001'),
  ('b0000000-0000-4000-8000-000000000002', 'Office move',     'New office, contracts and network', '#F59E0B', 'a0000000-0000-4000-8000-000000000001'),
  ('b0000000-0000-4000-8000-000000000003', 'Partner reports', 'Monthly numbers for partners',      '#8B5CF6', 'a0000000-0000-4000-8000-000000000001');

-- Deadlines count from the day the data is loaded, so the calendar is never empty.
WITH items (title, description, project, author, executor, checker, days, at, status) AS (
  VALUES
    ('Sign the office lease',          'Both copies, with the floor plan attached.',              2, 1, 3, 1, -16, '12:00', 'done'),
    ('Pick an internet provider',      'Compare three offers and write down why this one.',       2, 1, 4, 3, -13, '16:00', 'done'),
    ('Agree the push notification text','Short, one line, both languages.',                       1, 2, 3, 2, -11, '11:00', 'done'),
    ('Order branded mugs',             NULL,                                                      2, 3, 3, 1, -10, '15:00', 'not_actual'),
    ('Send November numbers',          'The table and one paragraph of comments.',                3, 1, 2, 3,  -8, '17:00', 'done'),
    ('Check crash reports',            'Look at the top five and open tickets.',                  1, 2, 4, 2,  -6, '10:00', 'expired'),
    ('Renew the test certificates',    'They run out at the end of the month.',                   1, 1, 4, 2,  -4, '18:00', 'done'),
    ('Collect partner feedback',       'Five short calls, notes in the shared folder.',           3, 1, 2, 1,  -3, '14:00', 'expired'),
    ('Book the moving company',        'Morning slot, insurance included.',                       2, 3, 3, 4,  -2, '12:00', 'done'),
    ('Review the sign-in screen',      'Check the texts, the error states and the small screen.', 1, 1, 2, 3,   1, '09:30', 'to_check'),
    ('Update the privacy page',        'Add the new analytics tool.',                             1, 2, 3, 1,   1, '15:00', 'to_check'),
    ('Test the backup restore',        'Restore yesterday''s copy to an empty server.',           1, 1, 4, 2,   2, '11:00', 'to_check'),
    ('Send December numbers',          'The same form as last month.',                            3, 1, 2, 3,   3, '17:00', 'to_check'),
    ('Set up the meeting room',        'Screen, microphone, two whiteboards.',                    2, 3, 4, 1,   5, '13:00', 'to_check'),
    ('Publish release notes',          NULL,                                                      1, 2, 2, 1,   6, '16:00', 'to_check'),
    ('Automate the partner report',    'An idea: build the table from the database.',             3, 1, 4, 1,   9, '10:00', 'ideas_backlog'),
    ('Plan the office opening',        'Date, guests, budget.',                                   2, 1, 3, 1,  12, '12:00', 'to_check'),
    ('Dark icons for the app',         NULL,                                                      1, 2, 3, 2,  15, '14:00', 'ideas_backlog')
)
INSERT INTO public.commitments (
  title, description, project_id, author_id, updated_by,
  responsible_executor_id, responsible_checker_id, deadline, status, created_at, updated_at
)
SELECT
  title, description,
  ('b0000000-0000-4000-8000-00000000000' || project)::uuid,
  ('a0000000-0000-4000-8000-00000000000' || author)::uuid,
  ('a0000000-0000-4000-8000-00000000000' || author)::uuid,
  ('a0000000-0000-4000-8000-00000000000' || executor)::uuid,
  ('a0000000-0000-4000-8000-00000000000' || checker)::uuid,
  CURRENT_DATE + days + at::time,
  status::public.commitment_status,
  CURRENT_DATE - 20 + INTERVAL '9 hours',
  -- Closed two hours before the deadline, expired right after it, the rest never touched.
  CASE status
    WHEN 'done' THEN CURRENT_DATE + days + at::time - INTERVAL '2 hours'
    WHEN 'not_actual' THEN CURRENT_DATE + days + at::time - INTERVAL '2 hours'
    WHEN 'expired' THEN CURRENT_DATE + days + at::time + INTERVAL '3 minutes'
    ELSE CURRENT_DATE - 20 + INTERVAL '9 hours'
  END
FROM items;

INSERT INTO public.notifications (user_id, commitment_id, type, created_at)
SELECT 'a0000000-0000-4000-8000-000000000001', c.id, n.type, NOW() - n.ago
FROM (VALUES
  ('Update the privacy page',  'assigned',       INTERVAL '40 minutes'),
  ('Collect partner feedback', 'status_changed', INTERVAL '3 hours'),
  ('Set up the meeting room',  'assigned',       INTERVAL '1 day')
) AS n (title, type, ago)
JOIN public.commitments c ON c.title = n.title;
