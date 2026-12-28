import { test, expect } from "@playwright/test";
import { BASE, holdScripts, psql } from "./helpers";

test.describe("Demo data", () => {
  test("the sign-in page offers the demo admin, who sees the demo team", async ({ page }) => {
    const release = await holdScripts(page);
    await page.goto(`${BASE}/en/login`, { waitUntil: "commit" });
    const fillIn = page.getByRole("button", { name: "Administrator" });
    await expect(fillIn).toBeDisabled();
    release();
    await fillIn.click();
    await page.locator("button[type='submit']").click();
    await expect(page).toHaveURL(/\/en\/calendar/, { timeout: 30_000 });
    await page.goto(`${BASE}/en/commitments`);
    await expect(page.locator("tr", { hasText: "Sign the office lease" })).toBeVisible();
    await page.goto(`${BASE}/en/settings`);
    await expect(page.locator("tr", { hasText: "member@demo.example" })).toBeVisible();
  });
});

test.describe("Scheduled jobs", () => {
  const run = (job: string) =>
    psql(`DO $$ BEGIN EXECUTE (SELECT command FROM cron.job WHERE jobname = '${job}'); END $$`);

  test("an open commitment past its deadline becomes expired", () => {
    const id = psql(
      `INSERT INTO public.commitments (title, author_id, deadline)
       SELECT 'E2E overdue', id, NOW() - INTERVAL '1 hour' FROM public.profiles LIMIT 1
       RETURNING id`,
    ).split("\n")[0];
    run("auto-expire-commitments");
    expect(psql(`SELECT status FROM public.commitments WHERE id = '${id}'`)).toBe("expired");
  });

  test("the reminder job reaches the app and leaves a notification", async () => {
    const id = psql(
      `INSERT INTO public.commitments (title, author_id, responsible_checker_id, deadline)
       SELECT 'E2E due soon', id, id, NOW() + INTERVAL '2 hours' FROM public.profiles LIMIT 1
       RETURNING id`,
    ).split("\n")[0];
    run("deadline-notifications");
    await expect
      .poll(() => psql(`SELECT type FROM public.notifications WHERE commitment_id = '${id}'`), {
        timeout: 20_000,
      })
      .toBe("deadline_approaching");
  });
});
