import { test, expect } from "@playwright/test";
import { BASE, holdFirstAnswer, openFilters, openNew, rowOf, statusOf } from "./helpers";

test.use({ storageState: "playwright/.auth/admin.json" });

test.describe("Commitments list page", () => {
  const sharedTitle = `E2E List ${Date.now()}`;

  test.beforeAll(async ({ browser }) => {
    // Seed at least one commitment so list isn't empty.
    const ctx = await browser.newContext({ storageState: "playwright/.auth/admin.json" });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/uk/calendar`);
    await openNew(page);
    await page.fill("#commitment-title", sharedTitle);
    const d = new Date();
    d.setDate(d.getDate() + 5);
    const pad = (n: number) => String(n).padStart(2, "0");
    await page.fill("input[type='datetime-local']", `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T09:30`);
    await page.click("button[type='submit']:has-text('Зберегти')");
    await expect(page.locator("text=Зобов'язання створено")).toBeVisible();
    await ctx.close();
  });

  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE}/uk/commitments`);
  });

  test("page renders with heading", async ({ page }) => {
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator("h1")).toContainText(/Зобов/);
  });

  test("table shows our seeded commitment", async ({ page }) => {
    await expect(page.locator(`text=${sharedTitle}`)).toBeVisible();
  });

  test("a commitment opens from the keyboard", async ({ page }) => {
    await page.getByRole("button", { name: sharedTitle }).press("Enter");
    await expect(page.getByRole("dialog")).toContainText(sharedTitle);
  });

  test("the status changes in the row, and Undo brings it back", async ({ page }) => {
    const title = `E2E Status ${Date.now()}`;
    await openNew(page);
    await page.fill("#commitment-title", title);
    await page.fill("#commitment-deadline", "2097-01-15T10:00");
    await page.click("button[type='submit']:has-text('Зберегти')");
    await expect(statusOf(page, title)).toHaveValue("to_check");

    await statusOf(page, title).selectOption("done");
    await expect(page.locator("text=Статус змінено")).toBeVisible();
    // The menu is not the way into the card.
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.reload();
    await expect(statusOf(page, title)).toHaveValue("done");

    await statusOf(page, title).selectOption("not_actual");
    await page.getByRole("button", { name: "Скасувати зміну" }).click();
    await expect(page.locator("text=Зміну скасовано")).toBeVisible();
    await page.reload();
    await expect(statusOf(page, title)).toHaveValue("done");
  });

  test("a click on a column sorts by it, and the button brings the groups back", async ({ page }) => {
    test.skip(page.viewportSize()!.width < 1024, "The columns are there on a wide screen only");
    const column = page.getByRole("columnheader", { name: "Заголовок" });
    const titles = async () =>
      (await page.locator("tbody tr td:nth-child(2)").allInnerTexts()).map((text) => text.trim());
    await expect(page.getByRole("rowheader").or(page.locator("th[scope='rowgroup']")).first()).toBeVisible();

    await column.getByRole("button").click();
    await expect(column).toHaveAttribute("aria-sort", "ascending");
    await expect(page.locator("th[scope='rowgroup']")).toHaveCount(0);
    const up = await titles();
    expect(up.length).toBeGreaterThan(10);
    expect(up).toEqual([...up].sort((a, b) => a.localeCompare(b)));

    await column.getByRole("button").click();
    await expect(column).toHaveAttribute("aria-sort", "descending");
    expect((await titles())[0]).toBe(up.at(-1));

    await page.getByRole("button", { name: "Групи за дедлайном" }).click();
    await expect(page.locator("th[scope='rowgroup']").first()).toBeVisible();
  });

  test("the search finds a commitment by its title and by its key", async ({ page }) => {
    const search = page.getByRole("textbox", { name: "Пошук зобов'язань" });
    await search.fill(sharedTitle.toUpperCase());
    await expect(rowOf(page, sharedTitle)).toBeVisible();
    await expect(page.locator("tbody tr").filter({ has: page.getByRole("button") })).toHaveCount(1);

    // The key is in the card.
    await page.getByRole("button", { name: sharedTitle }).click();
    const key = (await page.getByRole("dialog").innerText()).match(/SC-[0-9A-F]{5}/)![0];
    await page.keyboard.press("Escape");
    await search.fill(key.toLowerCase());
    await expect(rowOf(page, sharedTitle)).toBeVisible();

    await search.fill("no such commitment");
    await expect(page.locator("text=За цими фільтрами нічого немає")).toBeVisible();
    await page.getByRole("button", { name: "Очистити фільтри" }).first().click();
    await expect(search).toHaveValue("");
    await expect(rowOf(page, sharedTitle)).toBeVisible();
  });

  test("clicking a row opens view modal", async ({ page }) => {
    // The corner of the row: neither the title nor the menu of the status.
    await rowOf(page, sharedTitle).click({ position: { x: 6, y: 6 } });
    await expect(page.getByRole("dialog").getByRole("combobox", { name: "Змінити статус" })).toHaveValue("to_check");
  });

  test("filter pill restricts list", async ({ page }) => {
    await expect(page.locator(`text=${sharedTitle}`)).toBeVisible();
    // Toggle "Виконано" — our commitment is to_check so it should disappear
    await openFilters(page);
    await page.click("button:has-text('Виконано')");
    await expect(page.locator(`text=${sharedTitle}`)).toHaveCount(0);
    await page.locator("button:has-text('Очистити фільтри')").first().click();
    await expect(page.locator(`text=${sharedTitle}`)).toBeVisible();
  });

  test("a commitment created before the list has loaded is in the list", async ({ page }) => {
    // beforeEach has opened the page already, and its requests must not count.
    await page.goto("about:blank");
    const release = await holdFirstAnswer(page, "commitment.list");
    const title = `E2E Slow ${Date.now()}`;
    await page.goto(`${BASE}/uk/commitments`);
    await openNew(page);
    await page.fill("#commitment-title", title);
    await page.fill("#commitment-deadline", "2099-01-15T10:00");
    await page.click("button[type='submit']:has-text('Зберегти')");
    await expect(page.locator("text=Зобов'язання створено")).toBeVisible();
    release();
    await expect(page.locator("tr").filter({ hasText: title })).toBeVisible();
  });

  test("an edited commitment shows the new text at once", async ({ page }) => {
    const title = `E2E Edit ${Date.now()}`;
    await openNew(page);
    await page.fill("#commitment-title", title);
    await page.fill("#commitment-description", "Old description");
    await page.fill("#commitment-deadline", "2020-01-15T10:00");
    await page.click("button[type='submit']:has-text('Зберегти')");

    // The deadline is in the past, so the status is "expired".
    await expect(statusOf(page, title)).toHaveValue("expired");
    await expect(rowOf(page, title)).toContainText(/прострочено на \d[\d\s]* д/);

    const open = page.getByRole("button", { name: title });
    await open.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Old description");
    await dialog.getByRole("button", { name: "Редагувати" }).click();
    await page.fill("#commitment-description", "");
    await page.fill("#commitment-deadline", "2099-01-15T10:00");
    await page.click("button[type='submit']:has-text('Зберегти')");
    await expect(dialog).toHaveCount(0);

    await expect(statusOf(page, title)).toHaveValue("to_check");
    await open.click();
    await expect(dialog).toContainText("2099");
    await expect(dialog).not.toContainText("Old description");
  });
});
