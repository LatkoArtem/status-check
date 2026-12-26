/**
 * Four invented people, a stand-in for Resend that keeps the emails, and the
 * real tRPC routers on top of the database from db.ts.
 */
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { pg } from "./db";

export { pg };

export const PEOPLE = {
  admin: "a0000000-0000-4000-8000-000000000001",
  author: "a0000000-0000-4000-8000-000000000002",
  executor: "a0000000-0000-4000-8000-000000000003",
  checker: "a0000000-0000-4000-8000-000000000004",
};
type Person = keyof typeof PEOPLE;
for (const [name, id] of Object.entries(PEOPLE)) {
  // The trigger on auth.users creates the profile.
  await pg.query("INSERT INTO auth.users VALUES ($1, $2, $3)", [
    id,
    `${name}@test.example`,
    { name: `<b>${name}</b>` },
  ]);
}
await pg.query("UPDATE profiles SET role = 'admin' WHERE id = $1", [
  PEOPLE.admin,
]);

export const emails: { to: string; subject: string; html: string }[] = [];
const resend = createServer((req, res) => {
  let body = "";
  req.on("data", (chunk) => (body += chunk));
  req.on("end", () => {
    emails.push(JSON.parse(body));
    res.setHeader("content-type", "application/json");
    res.end('{"id":"test"}');
  });
});
await new Promise<void>((done) => resend.listen(0, "127.0.0.1", done));
resend.unref();

Object.assign(process.env, {
  NODE_ENV: "production", // no artificial delay in the tRPC middleware
  SUPABASE_SERVICE_ROLE_KEY: "test-service-key",
  RESEND_API_KEY: "test-resend-key",
  RESEND_BASE_URL: `http://127.0.0.1:${(resend.address() as AddressInfo).port}`,
});

// Imported last: these modules read the variables above when they load.
const { createCaller } = await import("~/server/api/root");
export const { POST: sendDeadlineEmails } = await import(
  "~/app/api/send-deadline-emails/route"
);

type Context = Parameters<typeof createCaller>[0];
export const as = (person: Person | null) =>
  createCaller({
    user: person && { id: PEOPLE[person] },
    headers: new Headers(),
  } as Context);

export const hoursFromNow = (hours: number) =>
  new Date(Date.now() + hours * 60 * 60 * 1000);
