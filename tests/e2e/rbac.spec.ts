import { test, expect } from "@playwright/test";
import { BASE, openNew, rowOf } from "./helpers";

test.describe("RBAC — member restrictions", () => {
  test.use({ storageState: "playwright/.auth/member.json" });

  test("member sees settings guard, not admin tabs", async ({ page }) => {
    await page.goto(`${BASE}/uk/settings`);
    await expect(page.locator("text=Тільки для адміністраторів")).toBeVisible();
    await expect(page.locator("button:has-text('Користувачі')")).toHaveCount(0);
    await expect(page.locator("button:has-text('Проєкти')")).toHaveCount(0);
  });

  test("member can create their own commitment", async ({ page }) => {
    await page.goto(`${BASE}/uk/calendar`);
    await openNew(page);
    const title = `Member commitment ${Date.now()}`;
    await page.fill("#commitment-title", title);
    const d = new Date();
    d.setDate(d.getDate() + 6);
    const pad = (n: number) => String(n).padStart(2, "0");
    await page.fill("input[type='datetime-local']", `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T13:00`);
    await page.click("button[type='submit']:has-text('Зберегти')");
    await expect(page.locator("text=Зобов'язання створено")).toBeVisible();
  });

  test("member sees Edit/Delete on their own commitment", async ({ page }) => {
    await page.goto(`${BASE}/uk/calendar`);
    // Create a commitment first
    await openNew(page);
    const title = `Owned ${Date.now()}`;
    await page.fill("#commitment-title", title);
    const d = new Date();
    d.setDate(d.getDate() + 7);
    const pad = (n: number) => String(n).padStart(2, "0");
    await page.fill("input[type='datetime-local']", `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T14:00`);
    await page.click("button[type='submit']:has-text('Зберегти')");
    await expect(page.locator("text=Зобов'язання створено")).toBeVisible();

    // Open it
    await page.goto(`${BASE}/uk/commitments`);
    await page.getByRole("button", { name: title }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("button", { name: "Редагувати" })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Видалити" })).toBeVisible();
    await expect(dialog.getByRole("combobox", { name: "Змінити статус" })).toBeVisible();
  });

  test("member can only look at what someone else added", async ({ page }) => {
    await page.goto(`${BASE}/uk/commitments`);
    // From the demo data, added by the demo admin.
    const row = rowOf(page, "Review the sign-in screen");
    await expect(row).toContainText("Очікує перевірки");
    await expect(row.getByRole("combobox")).toHaveCount(0);
    await row.getByRole("button").click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Check the texts");
    await expect(dialog.getByRole("combobox")).toHaveCount(0);
    for (const name of ["Редагувати", "Видалити", "Перенести на день"]) {
      await expect(dialog.getByRole("button", { name })).toHaveCount(0);
    }
  });
});
