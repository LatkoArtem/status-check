import { test, expect } from "@playwright/test";
import { BASE, holdFirstAnswer, holdScripts, openFilters, openNew } from "./helpers";

test.use({ storageState: "playwright/.auth/admin.json" });

test.describe("Calendar page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE}/uk/calendar`);
    await expect(page).toHaveURL(/\/uk\/calendar/);
  });

  test("FullCalendar renders with toolbar", async ({ page }) => {
    await expect(page.locator(".fc")).toBeVisible();
    await expect(page.locator(".fc-prev-button")).toBeVisible();
    await expect(page.locator(".fc-next-button")).toBeVisible();
  });

  test("status filter pills render and toggle", async ({ page }) => {
    await openFilters(page);
    const pill = page.getByRole("button", { name: "Виконано" });
    await expect(pill).toHaveAttribute("aria-pressed", "false");
    await pill.click();
    await expect(pill).toHaveAttribute("aria-pressed", "true");
    await pill.click();
    await expect(pill).toHaveAttribute("aria-pressed", "false");
  });

  test("a chosen filter stays after a reload", async ({ page }) => {
    await openFilters(page);
    const pill = page.getByRole("button", { name: "Виконано" });
    await pill.click();
    await expect(pill).toHaveAttribute("aria-pressed", "true");

    // React reports a page that differs from the one the server sent.
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.reload();
    await page.locator(".fc").waitFor();
    await openFilters(page);
    await expect(pill).toHaveAttribute("aria-pressed", "true");
    expect(errors.filter((message) => message.includes("React"))).toEqual([]);
  });

  test("buttons wait until the page is ready, so no click is lost", async ({ page }) => {
    // beforeEach has opened the page already.
    await page.goto("about:blank");
    const release = await holdScripts(page);
    await page.goto(`${BASE}/uk/calendar`, { waitUntil: "commit" });
    // The browser opens this menu itself, without the scripts of the page. By the
    // keyboard: a click of Playwright waits for a frame, and WebKit draws none yet.
    await page.locator("button[popovertarget='account-menu']").press("Enter");
    for (const name of ["Створити", "Переключити тему", "Сповіщення"]) {
      await expect(page.getByRole("button", { name })).toBeDisabled();
    }
    await expect(page.getByRole("button", { name: "Вийти" })).toBeEnabled();

    release();
    await openNew(page);
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("filter buttons stay in place when the projects load", async ({ page }) => {
    // beforeEach has opened the page already, and its requests must not count.
    await page.goto("about:blank");
    const release = await holdFirstAnswer(page, "project.list");
    await page.goto(`${BASE}/uk/calendar`);
    await page.locator(".fc").waitFor();
    await openFilters(page);
    const projects = page.getByLabel("Фільтр за проєктом").locator("option");
    const pill = page.getByRole("button", { name: "Виконано" });
    await expect(projects).toHaveCount(1);
    const before = await pill.boundingBox();
    release();
    await expect(projects).not.toHaveCount(1);
    expect(await pill.boundingBox()).toEqual(before);
  });

  test("Clear filters appears only when filter active", async ({ page }) => {
    const clearBtn = page.locator("button:has-text('Очистити фільтри')").first();
    await expect(clearBtn).toHaveCount(0);
    await openFilters(page);
    await page.click("button:has-text('Виконано')");
    await expect(clearBtn).toBeVisible();
    await clearBtn.click();
    await expect(clearBtn).toHaveCount(0);
  });

  test("New-commitment button opens modal with form", async ({ page }) => {
    await openNew(page);
    await expect(page.locator("input[type='datetime-local']")).toBeVisible();
    await expect(page.locator("text=Скасувати")).toBeVisible();
    await expect(page.locator("text=Зберегти")).toBeVisible();
  });

  test("Create commitment → toast → appears on calendar", async ({ page }) => {
    await openNew(page);
    const title = `E2E Calendar ${Date.now()}`;
    await page.fill("#commitment-title", title);
    // Use today's date so listWeek always contains the event regardless of
    // which weekday "today" lands on.
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const deadline = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T18:30`;
    await page.fill("input[type='datetime-local']", deadline);
    await page.click("button[type='submit']:has-text('Зберегти')");
    const message = page.getByRole("region", { name: "Сповіщення" });
    await expect(message).toContainText("Зобов'язання створено");
    await message.getByRole("button", { name: "Відкрити" }).click();
    await expect(page.getByRole("dialog")).toContainText(title);
    await page.keyboard.press("Escape");

    // Switch to list view — events on a busy day in month view get folded
    // behind a "+more" pill.
    await page.click(".fc-listWeek-button");
    await expect(
      page.locator(".fc-list-event").filter({ hasText: title }).first(),
    ).toBeVisible();
  });

  test("Click on event opens view modal with status change", async ({ page }) => {
    await openNew(page);
    const title = `E2E ViewOpen ${Date.now()}`;
    await page.fill("#commitment-title", title);
    // Today's date keeps the event inside `listWeek` regardless of weekday.
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    await page.fill(
      "input[type='datetime-local']",
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T19:00`,
    );
    await page.click("button[type='submit']:has-text('Зберегти')");
    await expect(page.locator("text=Зобов'язання створено")).toBeVisible();

    await page.click(".fc-listWeek-button");
    await page.locator(".fc-list").waitFor();

    await page
      .locator(".fc-list-event")
      .filter({ hasText: title })
      .first()
      .click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText(title);
    await expect(dialog.getByRole("combobox", { name: "Змінити статус" })).toBeVisible();
  });

  test("a deadline late in the evening is shown on its own day only", async ({ page }) => {
    const title = `E2E Late ${Date.now()}`;
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    await openNew(page);
    await page.fill("#commitment-title", title);
    await page.fill(
      "#commitment-deadline",
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T23:50`,
    );
    await page.click("button[type='submit']:has-text('Зберегти')");
    await page.click(".fc-listWeek-button");
    await expect(page.locator(".fc-list-event").filter({ hasText: title })).toHaveCount(1);
  });

  test("a deadline moves without a mouse", async ({ page }) => {
    const title = `E2E Move ${Date.now()}`;
    await openNew(page);
    await page.fill("#commitment-title", title);
    await page.fill("#commitment-deadline", "2098-03-10T09:30");
    await page.click("button[type='submit']:has-text('Зберегти')");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.goto(`${BASE}/uk/commitments`);
    await page.getByRole("button", { name: title }).press("Enter");
    await page.getByRole("button", { name: "Перенести на тиждень" }).press("Enter");
    await expect(page.getByRole("dialog")).toContainText(/17 бер\S* 2098, 09:30/);
    await page.getByRole("button", { name: "Скасувати зміну" }).press("Enter");
    await expect(page.getByRole("dialog")).toContainText(/10 бер\S* 2098, 09:30/);
  });

  test("dragging moves a deadline to another day, and Undo brings it back", async ({ page }) => {
    test.skip(page.viewportSize()!.width < 768, "A cell of a phone has no room for the title");
    // Three months ahead, where the other tests leave nothing.
    const day = new Date();
    day.setMonth(day.getMonth() + 3, 14);
    const pad = (n: number) => String(n).padStart(2, "0");
    const date = (d: number) => `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(d)}`;
    const title = `E2E Drag ${Date.now()}`;
    await openNew(page);
    await page.fill("#commitment-title", title);
    await page.fill("#commitment-deadline", `${date(14)}T10:20`);
    await page.click("button[type='submit']:has-text('Зберегти')");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    // Earlier runs leave their own on that day, and the fourth one hides behind "+1".
    await page.getByRole("textbox", { name: "Пошук зобов'язань" }).fill(title);
    for (let i = 0; i < 3; i++) await page.click(".fc-next-button");

    const on = (d: number) =>
      page.locator(`.fc-daygrid-day[data-date='${date(d)}'] .fc-event`).filter({ hasText: title });
    await expect(on(14)).toContainText("10:20");
    await on(14).dragTo(page.locator(`.fc-daygrid-day[data-date='${date(15)}']`), { steps: 12 });
    await expect(page.getByRole("region", { name: "Сповіщення" })).toContainText("Дедлайн перенесено");
    await expect(on(15)).toContainText("10:20");

    await page.getByRole("button", { name: "Скасувати зміну" }).click();
    await expect(on(14)).toContainText("10:20");
    await expect(on(15)).toHaveCount(0);
  });

  test("Validation: empty title shows error", async ({ page }) => {
    await openNew(page);
    const d = new Date();
    d.setDate(d.getDate() + 1);
    const pad = (n: number) => String(n).padStart(2, "0");
    await page.fill("input[type='datetime-local']", `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T12:00`);
    await page.click("button[type='submit']:has-text('Зберегти')");
    await expect(page.locator("text=Заголовок обов'язковий")).toBeVisible();
  });

  test("Modal closes on Escape", async ({ page }) => {
    await openNew(page);
    await expect(page.locator("input[type='datetime-local']")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("input[type='datetime-local']")).toBeHidden();
  });
});
