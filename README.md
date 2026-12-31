<p>
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="assets/header.webp">
  <img src="assets/header-motion.webp" alt="Status Check: an hourglass drawn with the project's own code" width="100%">
</picture>
</p>

Tracks team commitments and deadlines on a shared calendar. It is for small teams where one person does the work and another one checks that it is done. The person who added the commitment, or an admin, then marks it as done.

**[Open the live demo](https://latkoartem.github.io/status-check/en/login/)** and choose an administrator or a team member. There is nothing to sign up for: the same API and a PostgreSQL database start inside your browser tab, with an invented team. A reload brings the first data back.

The interface is in English and Ukrainian, with a light and a dark theme. The full app starts on your computer with one command and needs no keys.

<img src="assets/screens/calendar.webp" alt="Month calendar of the demo team. Each commitment is a small card with its time, a stripe in the colour of its status and a label with the status in words. On the left are the sections and the projects, above is the search and the Create button, then 2 overdue, 6 due in the next 7 days, and filters by project, checker and status" width="100%">

<img src="assets/divider.webp" alt="" width="100%">

## What you can do with it

- Give a commitment an executor, a checker, a project and a deadline with a time.
- See deadlines by month, by week or as a list, and drag one to another day. Without a mouse, two buttons in the card move the deadline by a day or by a week.
- Undo it. After an edit, a new status or a moved deadline, the message at the bottom has an Undo button that sends the old values back to the server. A deleted commitment cannot be brought back, so the app asks first.
- Follow the status. A new commitment is open and starts as "to check". After that it can be done, expired, not relevant or an idea for the backlog. A job in the database marks overdue ones as expired every 5 minutes. A new deadline opens them again.
- Filter by project, checker and status, or search by the title or the key of a commitment. The filters stay after a reload, the search does not.
- Get a notification when someone assigns you, when someone changes the status, and less than 24 hours before a deadline if you are the executor or the checker. The automatic changes to expired and back send none. With a [Resend](https://resend.com) key the same messages go out by email, in Ukrainian.

<img src="assets/screens/commitment.webp" alt="Card of one commitment. On the left: the description, who added it and when it last changed. On the right: a menu that changes the status, the deadline, executor, checker and project, and two buttons that move the deadline" width="100%">

The list puts what needs attention first: overdue, the next 7 days, later, ideas, closed. A click on a column sorts by it instead, and the status changes right in the row.

<img src="assets/screens/list.webp" alt="Table of commitments in groups. Overdue has 2, the next 7 days have 6. Each row has a key, title, status, executor, checker, project and deadline, written as in 2 days or 3 days overdue" width="100%">

On a phone the calendar opens as a list of the week, and the menu is at the bottom:

<img src="assets/screens/phone.webp" alt="Three phone screens: the week as a list, the commitments in groups, and the card of one commitment" width="100%">

Two roles decide who can change what:

| Action | Member | Admin |
|---|---|---|
| See all commitments, create new ones | yes | yes |
| Edit, delete or set the status of what you created | yes | yes |
| Edit, delete or set the status of what someone else created | no | yes |
| Manage projects and roles, see the email addresses of the team | no | yes |

Being the executor or the checker gives no extra permissions: they see the commitment and get its notifications.

## How it is built

The calendar calls the API. The API checks who is asking and writes to PostgreSQL. Jobs in the database mark overdue commitments and trigger the reminders, in the app and by email.

```mermaid
flowchart LR
  A["Calendar<br/>React"]:::warm --> B["API and permissions<br/>Next.js, tRPC"]:::soft --> C["Data and jobs<br/>PostgreSQL"]:::soft --> D["Reminders<br/>app and email"]:::cool
  D ~~~ E[" "]:::gap ~~~ F[" "]:::gap
  classDef warm fill:#0C0F18,stroke:#FF4A1C,color:#F4F6FF
  classDef soft fill:#0C0F18,stroke:#FFB35C,color:#F4F6FF
  classDef cool fill:#0C0F18,stroke:#2F6BFF,color:#F4F6FF
  classDef gap fill:none,stroke:none
```

| Part | Built with | Where |
|---|---|---|
| Interface | React, FullCalendar, Tailwind CSS | `src/app`, `src/components` |
| API and permissions | tRPC, Zod | `src/server/api` |
| Data | Drizzle ORM, PostgreSQL | `src/server/db`, `supabase/migrations` |
| Sign-in | Supabase Auth | `src/lib/supabase`, `src/middleware.ts` |
| Scheduled jobs | pg_cron | `supabase/migrations`, `docker/migrate.sh` |
| Emails | React Email, Resend | `src/emails`, `src/lib/email.ts` |
| Demo without a server | the same API and migrations on PGlite, PostgreSQL in WebAssembly | `src/demo`, `next.config.ts` |

## Run it

You need [Docker](https://docs.docker.com/get-started/get-docker/). The first start downloads about 1 GB of images and builds the app.

```bash
git clone https://github.com/LatkoArtem/status-check
cd status-check
docker compose up --build
```

Open http://localhost:3000/en. The sign-in page has two buttons that open the app with a demo account:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@demo.example` | `demo-password` |
| Member | `member@demo.example` | `demo-password` |

These accounts and the keys in `docker-compose.yml` are public. They are for a local start only, so all ports listen on `127.0.0.1`.

To change a port or to start without the demo data, create a file `.env` before the first start:

```bash
APP_PORT=3100
DEMO_DATA=
```

Without the demo data, register at `/en/register` and make yourself an admin. Later an admin changes roles in Settings.

```bash
docker compose exec db psql -U postgres -c "UPDATE profiles SET role = 'admin' WHERE email = 'you@example.com'"
```

`docker compose down -v` stops everything and deletes the data.

### Without Docker

The API tests below need only Node: they run the same migrations in PostgreSQL compiled to WebAssembly. The whole app needs a Supabase project, because sign-in is a separate service. This way was not checked for this version:

1. Create a project on [supabase.com](https://supabase.com) and run the files of `supabase/migrations` in its SQL editor, in order.
2. Copy `.env.example` to `.env` and fill it in. The file explains each variable.
3. Run `pnpm install` and `pnpm dev`.

## Tests

You need Node 22 or newer and pnpm.

```bash
pnpm install
pnpm test
```

These tests call the API and check the permissions of each role, the move to expired and back, the filters, the notifications and the emails.

With the app running in Docker, Playwright goes through the pages in three browsers and three screen sizes. It also checks accessibility and both scheduled jobs:

```bash
pnpm exec playwright install
pnpm test:e2e
```

If you changed `APP_PORT`, put the address in front: `BASE_URL=http://localhost:3100 pnpm test:e2e`.

The browser tests leave their own people, projects and commitments in the demo data. To get the clean demo back, run `docker compose down -v` and start the app again.

GitHub Actions runs both sets together with the linter, the type check and the build. [This run](https://github.com/LatkoArtem/status-check/actions/runs/52867463363) passed 24 API tests and 403 browser checks: 81 tests in five combinations of browser and screen size, plus one that prepares the accounts. Three more are skipped: column sorting on the two narrow screens, which do not have it, and dragging in the calendar on the phone, which is not tested.

What was checked and how:

- The app in Docker with the demo data: with all these tests, in GitHub Actions.
- Emails: only against a local stub server. None was sent through Resend.
- The demo: in a browser at four widths from 360 to 1440 px, with an accessibility check (axe) on every page and window.
- A hosted Supabase project and instant updates of the notification bell: not checked. In Docker the bell asks for news every 30 seconds.

## What it does not do yet

- The checker cannot mark the work as done. Only the author or an admin can.
- Every signed-in person sees all commitments. There are no separate teams.
- Anyone who can open the sign-in page can also register. For a closed team, turn new sign-ups off: in Supabase under Authentication, in Docker with `GOTRUE_DISABLE_SIGNUP`.
- There is no password recovery and no email confirmation in the interface.
- Emails are in Ukrainian only and show the deadline in one time zone for the whole team: `Europe/Kyiv`, or the one in `APP_TIMEZONE`.
- On a hosted Supabase project the hourly reminder job has to be created by hand. `docker/migrate.sh` shows the command.
