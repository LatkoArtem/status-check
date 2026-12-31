import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { BASE } from "./helpers";

/**
 * Accessibility smoke tests with @axe-core/playwright.
 * We run against WCAG 2 A & AA rules and fail on serious / critical violations.
 */
function builder(page: import("@playwright/test").Page) {
  return new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .disableRules(["region"]);
}

function severeViolations(results: { violations: Array<{ impact?: string | null; id: string }> }) {
  return results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
}

/** The button is half transparent until the page is ready, then it fades in. */
const expectButtonReady = (page: import("@playwright/test").Page) =>
  expect(page.locator("button[type='submit']")).toHaveCSS("opacity", "1");

test.describe("a11y — public pages", () => {
  for (const theme of ["dark", "light"]) {
    test(`login (uk), ${theme} theme`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.goto(`${BASE}/uk/login`);
      await expectButtonReady(page);
      const results = await builder(page).analyze();
      const severe = severeViolations(results);
      if (severe.length) console.log("login uk severe:", JSON.stringify(severe, null, 2));
      expect(severe).toEqual([]);
    });
  }

  test("login (en)", async ({ page }) => {
    await page.goto(`${BASE}/en/login`);
    await expectButtonReady(page);
    const results = await builder(page).analyze();
    const severe = severeViolations(results);
    if (severe.length) console.log("login en severe:", JSON.stringify(severe, null, 2));
    expect(severe).toEqual([]);
  });

  test("register (uk)", async ({ page }) => {
    await page.goto(`${BASE}/uk/register`);
    await expectButtonReady(page);
    const results = await builder(page).analyze();
    const severe = severeViolations(results);
    if (severe.length) console.log("register uk severe:", JSON.stringify(severe, null, 2));
    expect(severe).toEqual([]);
  });
});

test.describe("a11y — authenticated pages", () => {
  test.use({ storageState: "playwright/.auth/admin.json" });

  for (const theme of ["dark", "light"]) {
    test(`calendar (uk), ${theme} theme`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.goto(`${BASE}/uk/calendar`);
      await page.locator(".fc-event").first().waitFor({ state: "visible" });
      const results = await builder(page).analyze();
      const severe = severeViolations(results);
      if (severe.length) console.log("calendar severe:", JSON.stringify(severe, null, 2));
      expect(severe).toEqual([]);
    });

    test(`an open commitment (uk), ${theme} theme`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.goto(`${BASE}/uk/commitments`);
      await page.getByRole("button", { name: "Check crash reports" }).click();
      await page.locator("dialog dl").waitFor({ state: "visible" });
      // The window fades in, and a half transparent text has less contrast.
      await expect(page.locator("dialog")).toHaveCSS("opacity", "1");
      const results = await builder(page).analyze();
      const severe = severeViolations(results);
      if (severe.length) console.log("commitment severe:", JSON.stringify(severe, null, 2));
      expect(severe).toEqual([]);
    });

    test(`commitments (uk), ${theme} theme`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.goto(`${BASE}/uk/commitments`);
      // The demo data has a row with every status.
      await page.locator("tr").nth(1).waitFor({ state: "visible" });
      const results = await builder(page).analyze();
      const severe = severeViolations(results);
      if (severe.length) console.log("commitments severe:", JSON.stringify(severe, null, 2));
      expect(severe).toEqual([]);
    });
  }

  test("settings (uk) — admin view", async ({ page }) => {
    await page.goto(`${BASE}/uk/settings`);
    await page.locator("h1").waitFor({ state: "visible" });
    const results = await builder(page).analyze();
    const severe = severeViolations(results);
    if (severe.length) console.log("settings severe:", JSON.stringify(severe, null, 2));
    expect(severe).toEqual([]);
  });
});
