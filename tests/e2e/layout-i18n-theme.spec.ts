import { test, expect } from "@playwright/test";
import { BASE, holdFirstAnswer, openAccount, openLook, psql, readUsers } from "./helpers";

test.use({ storageState: "playwright/.auth/admin.json" });

test.describe("Layout — sidebar + header", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(`${BASE}/uk/calendar`);
  });

  test("sidebar shows three nav links", async ({ page }) => {
    await expect(page.locator("aside a:has-text('Календар')")).toBeVisible();
    await expect(page.locator("aside a:has-text('Зобов\\'язання')")).toBeVisible();
    await expect(page.locator("aside a:has-text('Налаштування')")).toBeVisible();
  });

  test("the account menu says who is signed in and has the way out", async ({ page }) => {
    await openAccount(page);
    await expect(page.locator("#account-menu")).toContainText("QA Admin");
    await expect(page.locator("#account-menu")).toContainText("Адміністратор");
    await expect(page.getByRole("button", { name: "Вийти" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Вийти" })).toBeHidden();
  });

  test("the side menu folds, stays folded after a reload and keeps its names", async ({ page }) => {
    const menu = page.locator("aside");
    const toggle = page.getByRole("button", { name: "Бічне меню" });
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    const width = async () => (await menu.boundingBox())!.width;
    expect(await width()).toBeGreaterThan(200);
    // The calendar takes the place that the menu has left, and gives it back.
    const end = () => page.locator(".fc-scrollgrid").evaluate((grid) => Math.round(grid.getBoundingClientRect().right));
    const right = await end();
    expect(right).toBeLessThan(1280);
    await toggle.click();
    expect(await width()).toBeLessThan(80);
    await expect.poll(end).toBe(right);
    await toggle.click();
    await expect.poll(end).toBe(right);
    await toggle.click();
    await page.reload();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(await width()).toBeLessThan(80);
    await menu.getByRole("link", { name: "Зобов'язання" }).click();
    await expect(page).toHaveURL(/\/uk\/commitments/);
  });

  test("on a tablet the side menu starts folded and opens", async ({ page }) => {
    await page.setViewportSize({ width: 834, height: 1112 });
    await page.reload();
    const toggle = page.getByRole("button", { name: "Бічне меню" });
    const width = async () => (await page.locator("aside").boundingBox())!.width;
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(await width()).toBeLessThan(80);
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(await width()).toBeGreaterThan(200);
  });

  test("a project in the side menu filters the list", async ({ page }) => {
    const project = page.locator("aside").getByRole("button", { name: "Office move" });
    await page.goto(`${BASE}/uk/settings`);
    await project.click();
    await expect(page).toHaveURL(/\/uk\/commitments/);
    await expect(project).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("tr", { hasText: "Sign the office lease" })).toBeVisible();
    await expect(page.locator("tr", { hasText: "Check crash reports" })).toHaveCount(0);
    await project.click();
    await expect(page.locator("tr", { hasText: "Check crash reports" })).toBeVisible();
  });

  test("header buttons stay in place when the user name loads", async ({ page }) => {
    // beforeEach has opened the page already, and its requests must not count.
    await page.goto("about:blank");
    const release = await holdFirstAnswer(page, "user.me");
    await page.goto(`${BASE}/uk/calendar`);
    await page.locator(".fc").waitFor();
    const name = page.getByRole("button", { name: "Акаунт: QA Admin" });
    const button = page.getByRole("button", { name: "Змінити мову" });
    await expect(name).toHaveCount(0);
    const before = await button.boundingBox();
    release();
    await expect(name).toBeVisible();
    expect(await button.boundingBox()).toEqual(before);
  });

  test("navigating to commitments updates active nav", async ({ page }) => {
    await page.click("aside a:has-text('Зобов\\'язання')");
    await expect(page).toHaveURL(/\/uk\/commitments/);
    const current = page.locator("aside a[aria-current='page']");
    await expect(current).toHaveCount(1);
    await expect(current).toHaveText("Зобов'язання");
  });
});

test.describe("Layout — phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the menu is at the bottom and never covered", async ({ page }) => {
    await page.goto(`${BASE}/uk/calendar`);
    const link = page.locator("aside").getByRole("link", { name: "Зобов'язання" });
    const box = (await link.boundingBox())!;
    expect(box.y + box.height).toBeGreaterThan(840);
    await link.click();
    await expect(page).toHaveURL(/\/uk\/commitments/);
    await expect(link).toHaveAttribute("aria-current", "page");
  });

  test("nothing is wider than the screen", async ({ page }) => {
    for (const path of ["calendar", "commitments", "settings"]) {
      await page.goto(`${BASE}/uk/${path}`);
      await page.locator(".fc-list, table").first().waitFor();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    }
  });
});

test.describe("i18n — locale switch", () => {
  test("switching locale changes URL and text", async ({ page }) => {
    await page.goto(`${BASE}/uk/calendar`);
    await expect(page.locator("h1")).toContainText("Календар");
    const language = page.getByRole("button", { name: /^(Змінити мову|Switch language)/ });
    await openLook(page);
    await language.click();
    await expect(page).toHaveURL(/\/en\/calendar/);
    await expect(page.locator("h1")).toContainText("Calendar");
    // Switch back
    await openLook(page);
    await language.click();
    await expect(page).toHaveURL(/\/uk\/calendar/);
    await expect(page.locator("h1")).toContainText("Календар");
  });

  test("html lang attribute matches the locale", async ({ page }) => {
    await page.goto(`${BASE}/uk/calendar`);
    await expect(page.locator("html")).toHaveAttribute("lang", "uk");
    await page.goto(`${BASE}/en/calendar`);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});

test.describe("Theme toggle", () => {
  test("toggling theme flips html.dark class", async ({ page }) => {
    await page.goto(`${BASE}/uk/calendar`);
    const html = page.locator("html");
    const initial = await html.getAttribute("class");
    await openLook(page);
    const toggle = page.getByRole("button", { name: "Переключити тему" });
    await toggle.click();
    await page.waitForTimeout(300);
    const after = await html.getAttribute("class");
    expect(after).not.toBe(initial);
    // Toggle back
    await toggle.click();
    await page.waitForTimeout(300);
    const back = await html.getAttribute("class");
    expect(back).toBe(initial);
  });

  test("the theme follows the system until someone chooses one", async ({ page }) => {
    const html = page.locator("html");
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto(`${BASE}/uk/calendar`);
    await expect(html).toHaveClass(/dark/);
    await page.emulateMedia({ colorScheme: "light" });
    await expect(html).not.toHaveClass(/dark/);
    await openLook(page);
    await page.getByRole("button", { name: "Переключити тему" }).click();
    await expect(html).toHaveClass(/dark/);
    await page.reload();
    await expect(html).toHaveClass(/dark/);
  });
});

test.describe("Notifications bell", () => {
  test("bell is visible and opens dropdown", async ({ page }) => {
    await page.goto(`${BASE}/uk/calendar`);
    const bell = page.locator("button[aria-label^='Сповіщення']");
    await expect(bell).toBeVisible();
    await bell.click();
    await expect(page.locator("text=Сповіщення").first()).toBeVisible();
  });

  test("empty state renders when no notifications", async ({ page }) => {
    await page.goto(`${BASE}/uk/calendar`);
    await page.click("button[aria-label^='Сповіщення']");
    // Either notifications exist OR the empty state shows
    const noNotifs = page.locator("text=Сповіщень ще немає");
    const list = page.locator("button[aria-label^='Сповіщення'] + div button").first();
    await expect(noNotifs.or(list)).toBeVisible();
  });

  test("a notification opens its commitment and counts as read", async ({ page }) => {
    const title = `E2E Bell ${Date.now()}`;
    psql(
      `WITH me AS (SELECT id FROM public.profiles WHERE email = '${readUsers().admin.email}'),
            added AS (INSERT INTO public.commitments (title, author_id, deadline)
                      SELECT '${title}', id, NOW() + INTERVAL '9 days' FROM me RETURNING id)
       INSERT INTO public.notifications (user_id, commitment_id, type)
       SELECT me.id, added.id, 'assigned' FROM me, added`,
    );
    await page.goto(`${BASE}/uk/calendar`);
    const bell = page.locator("button[aria-label^='Сповіщення']");
    const item = page.locator("#notifications").getByRole("button", { name: title });
    await bell.click();
    await expect(item.getByRole("img", { name: "Ще не прочитано" })).toBeVisible();
    await item.click();
    await expect(page.locator("#notifications")).toBeHidden();
    await expect(page.getByRole("dialog")).toContainText(title);
    await page.keyboard.press("Escape");
    await bell.click();
    await expect(item).toBeVisible();
    await expect(item.getByRole("img", { name: "Ще не прочитано" })).toHaveCount(0);
  });
});
