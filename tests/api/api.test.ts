import assert from "node:assert/strict";
import { beforeEach, describe, test } from "node:test";
import {
  as,
  emails,
  hoursFromNow,
  PEOPLE,
  pg,
  sendDeadlineEmails,
} from "./setup";

const forbidden = { code: "FORBIDDEN" };

const create = (fields = {}) =>
  as("author").commitment.create({
    title: "Check the report",
    deadline: hoursFromNow(72),
    ...fields,
  });

const statusOf = async (id: string) =>
  (await as("author").commitment.byId({ id })).status;

/** Emails are sent after the response, so wait until they arrive. */
async function waitForEmails(count: number) {
  for (let i = 0; i < 100 && emails.length < count; i++) {
    await new Promise((r) => setTimeout(r, 50));
  }
  // A moment more, to catch one email too many.
  await new Promise((r) => setTimeout(r, 100));
  assert.equal(emails.length, count);
}

beforeEach(async () => {
  await pg.exec("DELETE FROM notifications; DELETE FROM commitments; DELETE FROM projects;");
  emails.length = 0;
});

describe("permissions", () => {
  test("a visitor who is not signed in gets nothing", async () => {
    await assert.rejects(as(null).commitment.list(), { code: "UNAUTHORIZED" });
    await assert.rejects(as(null).user.listAll(), { code: "UNAUTHORIZED" });
  });

  test("a member cannot change or delete someone else's commitment", async () => {
    const { id } = (await create())!;
    const other = as("checker").commitment;
    await assert.rejects(other.update({ id, title: "Mine now" }), forbidden);
    await assert.rejects(other.updateStatus({ id, status: "done" }), forbidden);
    await assert.rejects(other.delete({ id }), forbidden);
    assert.equal((await as("author").commitment.byId({ id })).title, "Check the report");
  });

  test("the author and an admin can", async () => {
    const { id } = (await create())!;
    await as("author").commitment.updateStatus({ id, status: "done" });
    assert.equal(await statusOf(id), "done");
    await as("admin").commitment.update({ id, title: "Edited by an admin" });
    await as("admin").commitment.delete({ id });
    const own = (await create())!;
    await as("author").commitment.delete({ id: own.id });
    assert.deepEqual(await as("author").commitment.list(), []);
  });

  test("only an admin manages projects and roles", async () => {
    const member = as("author");
    await assert.rejects(member.project.create({ name: "New" }), forbidden);
    await assert.rejects(member.user.list(), forbidden);
    await assert.rejects(
      member.user.updateRole({ userId: PEOPLE.author, role: "admin" }),
      forbidden,
    );
    const { id } = (await as("admin").project.create({ name: "New" }))!;
    await assert.rejects(member.project.update({ id, name: "Mine now" }), forbidden);
    await assert.rejects(member.project.delete({ id }), forbidden);
    assert.equal((await as("admin").project.update({ id, name: "Edited" })).name, "Edited");
    await as("admin").project.delete({ id });
    assert.deepEqual(await member.project.list(), []);
  });

  test("a member cannot become an admin through the Supabase REST API", async () => {
    // PostgREST runs queries as this role with this setting.
    await pg.transaction(async (tx) => {
      await tx.query("SELECT set_config('request.jwt.claim.sub', $1, true)", [PEOPLE.author]);
      await tx.exec("SET LOCAL ROLE authenticated");
      await tx.query("UPDATE profiles SET name = 'New name' WHERE id = $1", [PEOPLE.author]);
      await assert.rejects(
        tx.query("UPDATE profiles SET role = 'admin' WHERE id = $1", [PEOPLE.author]),
        /permission denied/,
      );
      await tx.rollback();
    });
  });
});

describe("email addresses", () => {
  test("only an admin gets them from the API", async () => {
    await create({ responsibleExecutorId: PEOPLE.author });
    const member = as("author");
    const answers = [
      await member.user.listAll(),
      await member.commitment.list(),
      await member.project.list(),
    ];
    assert.ok(!JSON.stringify(answers).includes("@test.example"));
    assert.equal((await member.user.me())!.email, "author@test.example");
    assert.ok((await as("admin").user.list()).every((u) => u.email.endsWith("@test.example")));
  });

  test("nobody gets them through the Supabase REST API", async () => {
    // PostgREST runs queries as these roles.
    for (const [role, sql, allowed] of [
      ["authenticated", "SELECT name, role FROM profiles", true],
      ["authenticated", "SELECT email FROM profiles", false],
      ["authenticated", "SELECT * FROM profiles", false],
      ["anon", "SELECT name FROM profiles", false],
    ] as const) {
      await pg.transaction(async (tx) => {
        await tx.exec(`SET LOCAL ROLE ${role}`);
        if (allowed) assert.equal((await tx.query(sql)).rows.length, 4);
        else await assert.rejects(tx.query(sql), /permission denied/);
        await tx.rollback();
      });
    }
  });
});

describe("deadline and status", () => {
  test("a commitment created in the past is expired at once", async () => {
    assert.equal((await create())!.status, "to_check");
    assert.equal((await create({ deadline: hoursFromNow(-1) }))!.status, "expired");
  });

  test("the scheduled job expires only open commitments past the deadline", async () => {
    const late = (await create())!;
    const lateButDone = (await create())!;
    const future = (await create())!;
    await as("author").commitment.updateStatus({ id: lateButDone.id, status: "done" });
    await pg.query(
      "UPDATE commitments SET deadline = now() - interval '1 minute' WHERE id = ANY($1)",
      [[late.id, lateButDone.id]],
    );

    const { rows } = await pg.query<{ schedule: string; command: string }>(
      "SELECT schedule, command FROM cron.job WHERE jobname = 'auto-expire-commitments'",
    );
    assert.equal(rows[0]!.schedule, "*/5 * * * *");
    await pg.exec(rows[0]!.command);

    assert.equal(await statusOf(late.id), "expired");
    assert.equal(await statusOf(lateButDone.id), "done");
    assert.equal(await statusOf(future.id), "to_check");
  });

  test("moving the deadline reopens an expired commitment", async () => {
    const { id } = (await create({ deadline: hoursFromNow(-1) }))!;
    await as("author").commitment.update({ id, title: "New title" });
    assert.equal(await statusOf(id), "expired");
    await as("author").commitment.update({ id, deadline: hoursFromNow(24) });
    assert.equal(await statusOf(id), "to_check");
  });

  test("moving the deadline does not reopen a closed commitment", async () => {
    const { id } = (await create())!;
    await as("author").commitment.updateStatus({ id, status: "done" });
    await as("author").commitment.update({ id, deadline: hoursFromNow(-24) });
    assert.equal(await statusOf(id), "done");
  });
});

test("filters narrow the list and work together", async () => {
  const project = (await as("admin").project.create({ name: "App" }))!;
  await create({ title: "in the project", projectId: project.id });
  await create({ title: "checked", responsibleCheckerId: PEOPLE.checker });
  const both = (await create({
    title: "both",
    projectId: project.id,
    responsibleCheckerId: PEOPLE.checker,
    deadline: hoursFromNow(-1),
  }))!;

  const titles = async (input: Parameters<ReturnType<typeof as>["commitment"]["list"]>[0]) =>
    (await as("author").commitment.list(input)).map((c) => c.title).sort();

  assert.equal((await titles(undefined)).length, 3);
  assert.deepEqual(await titles({ projectId: project.id }), ["both", "in the project"]);
  assert.deepEqual(await titles({ checkerId: PEOPLE.checker }), ["both", "checked"]);
  assert.deepEqual(await titles({ status: ["expired", "done"] }), ["both"]);
  assert.deepEqual(await titles({ projectId: project.id, status: ["to_check"] }), ["in the project"]);
  assert.deepEqual(await titles({ from: hoursFromNow(0) }), ["checked", "in the project"]);
  assert.equal((await as("author").commitment.byId({ id: both.id })).projectName, "App");
  await waitForEmails(2);
});

describe("notifications", () => {
  const typesFor = async (person: "executor" | "checker" | "author") =>
    (await as(person).notification.list()).map((n) => n.type);

  test("assigned people hear about it once, in the app and by email", async () => {
    await create({
      responsibleExecutorId: PEOPLE.executor,
      responsibleCheckerId: PEOPLE.executor,
    });
    assert.deepEqual(await typesFor("executor"), ["assigned"]);
    await waitForEmails(1);
    assert.equal(emails[0]!.to, "executor@test.example");
    // A name is text, not HTML.
    assert.match(emails[0]!.html, /&lt;b&gt;executor&lt;\/b&gt;/);
  });

  test("a later assignment is announced too, the author's own is not", async () => {
    const { id } = (await create({ responsibleExecutorId: PEOPLE.author }))!;
    await as("author").commitment.update({ id, responsibleCheckerId: PEOPLE.checker });
    await as("author").commitment.update({ id, responsibleCheckerId: PEOPLE.checker });
    assert.deepEqual(await typesFor("checker"), ["assigned"]);
    assert.deepEqual(await typesFor("author"), []);
    await waitForEmails(1);
    assert.equal(emails[0]!.to, "checker@test.example");
  });

  test("emails give the deadline in the time zone of the team", async (t) => {
    const deadline = async (iso: string) => {
      emails.length = 0;
      await create({ deadline: new Date(iso), responsibleCheckerId: PEOPLE.checker });
      await waitForEmails(1);
      return emails[0]!.html.match(/\d+ \S+ 20\d\d р\. о [^<]+/)?.[0];
    };
    t.after(() => delete process.env.APP_TIMEZONE);
    assert.equal(await deadline("2026-12-28T15:00:00Z"), "28 грудня 2026 р. о 17:00 GMT+2");
    assert.equal(await deadline("2026-07-01T22:30:00Z"), "2 липня 2026 р. о 01:30 GMT+3");
    process.env.APP_TIMEZONE = "America/New_York";
    assert.equal(await deadline("2026-12-28T15:00:00Z"), "28 грудня 2026 р. о 10:00 GMT-5");
  });

  test("a new status reaches everyone except the person who set it", async () => {
    const { id } = (await create({ responsibleCheckerId: PEOPLE.checker }))!;
    await waitForEmails(1);
    await as("admin").commitment.updateStatus({ id, status: "done" });
    assert.deepEqual(await typesFor("author"), ["status_changed"]);
    assert.equal((await typesFor("checker")).length, 2);
    await waitForEmails(3);
    const toAuthor = emails.find((e) => e.to === "author@test.example")!;
    assert.match(toAuthor.html, /&lt;b&gt;author&lt;\/b&gt;/);
  });

  test("people see and read only their own", async () => {
    await create({ responsibleCheckerId: PEOPLE.checker });
    const [mine] = await as("checker").notification.list();
    await as("author").notification.markRead({ id: mine!.id });
    assert.equal(await as("checker").notification.unreadCount(), 1);
    await as("checker").notification.markRead({ id: mine!.id });
    assert.equal(await as("checker").notification.unreadCount(), 0);
    await waitForEmails(1);
  });
});

describe("reminder a day before the deadline", () => {
  const call = async (key: string) => {
    const response = await sendDeadlineEmails(
      new Request("http://app/api/send-deadline-emails", {
        method: "POST",
        headers: { authorization: `Bearer ${key}` },
      }) as Parameters<typeof sendDeadlineEmails>[0],
    );
    return { status: response.status, body: await response.json() };
  };

  test("needs the service key", async () => {
    assert.equal((await call("wrong")).status, 401);
  });

  test("goes out once to the executor and the checker of what is open and due within 24 hours", async () => {
    const people = { responsibleExecutorId: PEOPLE.executor, responsibleCheckerId: PEOPLE.checker };
    await create({ title: "soon", deadline: hoursFromNow(20), ...people });
    await create({ title: "later", deadline: hoursFromNow(30), ...people });
    const closed = (await create({ title: "closed", deadline: hoursFromNow(20), ...people }))!;
    await as("author").commitment.updateStatus({ id: closed.id, status: "done" });
    const missed = (await create({ title: "missed", ...people }))!;
    // The job that marks it as expired has not run yet.
    await pg.query("UPDATE commitments SET deadline = now() - interval '1 minute' WHERE id = $1", [missed.id]);
    await waitForEmails(10); // two for each assignment and two about the new status
    emails.length = 0;

    assert.deepEqual((await call("test-service-key")).body, { sent: 2 });
    assert.deepEqual((await call("test-service-key")).body, { sent: 0 });
    await waitForEmails(2);
    assert.deepEqual(emails.map((e) => e.to).sort(), ["checker@test.example", "executor@test.example"]);
    for (const email of emails) {
      assert.match(email.subject, /soon/);
      assert.match(email.html, /о \d\d:\d\d GMT\+[23]</);
    }
  });

  test("comes once per deadline, however late the hourly job starts", async () => {
    const { id } = (await create({ deadline: hoursFromNow(0.5), responsibleCheckerId: PEOPLE.checker }))!;
    assert.deepEqual((await call("test-service-key")).body, { sent: 1 });
    await pg.exec(`UPDATE notifications SET created_at = now() - interval '23 hours 1 second'
                   WHERE type = 'deadline_approaching'`);
    assert.deepEqual((await call("test-service-key")).body, { sent: 0 });

    // The new deadline is more than a day after that reminder.
    await as("author").commitment.update({ id, deadline: hoursFromNow(2) });
    assert.deepEqual((await call("test-service-key")).body, { sent: 1 });
    await waitForEmails(3);
  });
});

test("people with the same name keep their order after a role change", async () => {
  await pg.exec("UPDATE profiles SET name = 'Same' WHERE role = 'member'");
  const order = async () => (await as("admin").user.list()).map((u) => u.email);
  const before = await order();
  await as("admin").user.updateRole({ userId: PEOPLE.author, role: "member" });
  assert.deepEqual(await order(), before);
});
