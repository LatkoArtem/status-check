<p>
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="assets/header.webp">
  <img src="assets/header-motion.webp" alt="Status Check: an hourglass drawn with the project's own code" width="100%">
</picture>
</p>

Tracks team commitments and deadlines on a shared calendar. It is for small teams where one person does the work and another one checks that it is done. The person who added the commitment, or an admin, then marks it as done.

It starts with one command, needs no keys and opens with an invented demo team. The interface is in English and Ukrainian.

The website in the About section of this repository is an online copy. It has no demo accounts, so the easiest way to look around is to start the app on your computer.

<img src="assets/screens/calendar.webp" alt="Month calendar with commitments of the demo team, each with a dot in the colour of its status, and filters by project, checker and status above it" width="100%">

<img src="assets/divider.webp" alt="" width="100%">

## What you can do with it

- Give a commitment an executor, a checker, a project and a deadline with a time.
- See deadlines by month, by week or as a list, and drag one to another day.
- Follow the status. A new commitment is open and starts as "to check". After that it can be done, expired, not relevant or an idea for the backlog. A job in the database marks overdue ones as expired every 5 minutes. A new deadline opens them again.
- Filter by project, checker and status. The filters stay after a reload.
- Get a notification when someone assigns you, when someone changes the status, and less than 24 hours before a deadline if you are the executor or the checker. The automatic changes to expired and back send none. With a [Resend](https://resend.com) key the same messages go out by email, in Ukrainian.

<img src="assets/screens/commitment.webp" alt="Card of one commitment: status, deadline, description, project, executor, checker, author and a button that changes the status" width="100%">

The same commitments as a table:

<img src="assets/screens/list.webp" alt="Table of commitments with status, deadline, project, executor and checker" width="100%">

Two roles decide who can change what:

| Action | Member | Admin |
|---|---|---|
| See all commitments, create new ones | yes | yes |
| Edit, delete or set the status of what you created | yes | yes |
| Edit, delete or set the status of what someone else created | no | yes |
| Manage projects and roles | no | yes |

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

## Run it

You need [Docker](https://docs.docker.com/get-started/get-docker/). The first start downloads about 1 GB of images and builds the app.

```bash
git clone https://github.com/LatkoArtem/status-check
cd status-check
docker compose up --build
```

Open http://localhost:3000/en. The sign-in page has two buttons that fill in a demo account:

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

GitHub Actions runs both sets together with the linter, the type check and the build. [The run for this version](https://github.com/LatkoArtem/status-check/actions/runs/51892824909) passed 18 API tests and 306 browser checks: 61 tests in five combinations of browser and screen size, plus one that prepares the accounts.

What was checked and how:

- The app in Docker with the demo data: in a browser and with all tests.
- Emails: only against a local stub server. None was sent through Resend.
- The online copy, a hosted Supabase project and instant updates of the notification bell: not checked. In Docker the bell asks for news every 30 seconds.

## What it does not do yet

- The checker cannot mark the work as done. Only the author or an admin can.
- Every signed-in person sees all commitments and the email addresses of the team. There are no separate teams.
- There is no password recovery and no email confirmation in the interface.
- Emails are in Ukrainian only and show the deadline in one time zone for the whole team: `Europe/Kyiv`, or the one in `APP_TIMEZONE`.
- On a hosted Supabase project the hourly reminder job has to be created by hand. `docker/migrate.sh` shows the command.
