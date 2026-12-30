import { test, expect } from "@playwright/test";
import { BASE, holdFirstAnswer } from "./helpers";

test.describe("Settings — admin", () => {
  test.use({ storageState: "playwright/.auth/admin.json" });

  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE}/uk/settings`);
  });

  test("admin sees Users + Projects tabs", async ({ page }) => {
    await expect(page.locator("h1")).toContainText("Налаштування");
    await expect(page.locator("button:has-text('Користувачі')")).toBeVisible();
    await expect(page.locator("button:has-text('Проєкти')")).toBeVisible();
  });

  test("users table renders with current admin marked", async ({ page }) => {
    await expect(page.locator("table")).toBeVisible();
    // "You" or "Ви" badge identifies the current row
    await expect(page.locator("span", { hasText: /^(You|Ви)$/ }).first()).toBeVisible();
  });

  test("admin can switch to projects tab and create a project", async ({ page }) => {
    await page.click("button:has-text('Проєкти')");
    const projectName = `E2E Proj ${Date.now()}`;
    await page.click("button:has-text('Новий проєкт')");
    await page.fill("#project-name", projectName);
    await page.click("button:has-text('Зберегти')");
    await expect(page.locator("text=Проєкт створено")).toBeVisible();
    await expect(page.locator("main li", { hasText: projectName })).toBeVisible();
  });

  test("a project created before the list has loaded is in the list", async ({ page }) => {
    // The page has its list already. The one after the first project is held back,
    // so the second project appears while that older answer is still on its way.
    await page.click("button:has-text('Проєкти')");
    await expect(page.locator("main li", { hasText: "Mobile app" })).toBeVisible();
    const release = await holdFirstAnswer(page, "project.list");
    const names = ["first", "second"].map((n) => `E2E Slow ${n} ${Date.now()}`);
    for (const [i, name] of names.entries()) {
      await page.click("button:has-text('Новий проєкт')");
      await page.locator("#project-name").fill(name);
      await page.click("button:has-text('Зберегти')");
      await expect(page.locator("text=Проєкт створено")).toHaveCount(i + 1);
      await expect(page.getByRole("dialog")).toHaveCount(0);
    }
    release();
    for (const name of names) await expect(page.locator("main li", { hasText: name })).toBeVisible();
  });

  test("admin can edit a project", async ({ page }) => {
    await page.click("button:has-text('Проєкти')");
    // Create one first
    const orig = `E2E Edit ${Date.now()}`;
    await page.click("button:has-text('Новий проєкт')");
    await page.locator("#project-name").fill(orig);
    await page.click("button:has-text('Зберегти')");
    await expect(page.locator("main li", { hasText: orig })).toBeVisible();

    // Edit — use the localized aria-label we put on the icon button
    await page.locator(`button[aria-label="Редагувати ${orig}"]`).click();
    const renamed = orig + " (edited)";
    await page.locator("#project-name").fill(renamed);
    await page.click("button:has-text('Зберегти')");
    await expect(page.locator("text=Проєкт оновлено")).toBeVisible();
    await expect(page.locator("main li", { hasText: renamed })).toBeVisible();
  });

  test("admin can change another user's role", async ({ page }) => {
    // Role selects are scoped by their aria-label.
    const select = page.locator("select[aria-label^='Змінити роль']").first();
    await expect(select).toBeVisible();
    const original = await select.inputValue();
    const next = original === "admin" ? "member" : "admin";
    await select.selectOption(next);
    await expect(page.locator("text=Роль змінено")).toBeVisible();
    await page.reload();
    await expect(select).toHaveValue(next);
    // Revert to keep test fixtures stable
    await select.selectOption(original);
    await expect(page.locator("text=Роль змінено")).toBeVisible();
  });
});

test.describe("Settings — member RBAC guard", () => {
  test.use({ storageState: "playwright/.auth/member.json" });

  test("member sees admin-only guard", async ({ page }) => {
    await page.goto(`${BASE}/uk/settings`);
    await expect(page.locator("text=Тільки для адміністраторів")).toBeVisible();
    await expect(page.locator("button:has-text('Користувачі')")).toHaveCount(0);
  });
});
