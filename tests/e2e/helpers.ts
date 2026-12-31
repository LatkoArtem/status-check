import { type Page, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export const BASE = process.env.BASE_URL ?? "http://localhost:3000";
export const TEST_PASSWORD = "TestPassword123!";

const AUTH_DIR = path.join(process.cwd(), "playwright/.auth");
const USERS_FILE = path.join(AUTH_DIR, "users.json");

export interface TestUser {
  name: string;
  email: string;
  password: string;
  role: "admin" | "member";
}

export interface PersistedUsers {
  admin: TestUser;
  member: TestUser;
}

export function readUsers(): PersistedUsers {
  if (!fs.existsSync(USERS_FILE)) {
    throw new Error(
      `Users file not found at ${USERS_FILE}. Did the setup project run?`,
    );
  }
  return JSON.parse(fs.readFileSync(USERS_FILE, "utf-8")) as PersistedUsers;
}

export function writeUsers(users: PersistedUsers) {
  fs.mkdirSync(AUTH_DIR, { recursive: true });
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

/**
 * Runs SQL in the database of the running docker-compose.yml. If the stack was
 * started with `docker compose -p <name>`, set COMPOSE_PROJECT_NAME=<name>.
 */
export function psql(sql: string): string {
  return execFileSync(
    "docker",
    ["compose", "exec", "-T", "db", "psql", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-tAc", sql],
    { encoding: "utf8" },
  ).trim();
}

export function uniqueEmail(prefix: string) {
  return `${prefix}.${Date.now()}.${Math.floor(Math.random() * 1e6)}@playwright.test`;
}

export async function gotoLogin(page: Page, locale: "uk" | "en" = "uk") {
  await page.goto(`${BASE}/${locale}/login`);
}

export async function gotoRegister(page: Page, locale: "uk" | "en" = "uk") {
  await page.goto(`${BASE}/${locale}/register`);
}

export async function register(
  page: Page,
  user: { name: string; email: string; password: string },
  locale: "uk" | "en" = "uk",
) {
  await gotoRegister(page, locale);
  await page.fill("input#name", user.name);
  await page.fill("input#email", user.email);
  await page.fill("input#password", user.password);
  await page.fill("input#confirmPassword", user.password);
  await Promise.all([
    page.waitForURL(new RegExp(`/${locale}/calendar`)),
    page.click("button[type='submit']"),
  ]);
  await expect(page).toHaveURL(new RegExp(`/${locale}/calendar`));
}

export async function login(
  page: Page,
  email: string,
  password: string = TEST_PASSWORD,
  locale: "uk" | "en" = "uk",
) {
  await gotoLogin(page, locale);
  await page.fill("input[type='email']", email);
  await page.fill("input[type='password']", password);
  await Promise.all([
    page.waitForURL(new RegExp(`/${locale}/calendar`)),
    page.click("button[type='submit']"),
  ]);
}

/** Signing out is in the account menu. On a phone the theme and the language are there too. */
export const openAccount = (page: Page) =>
  page.locator("button[popovertarget='account-menu']").click();

export async function openLook(page: Page) {
  if (page.viewportSize()!.width < 768) await openAccount(page);
}

/** The button in the header opens the form for a new commitment on every page. */
export const openNew = (page: Page) =>
  page.getByRole("button", { name: "Створити", exact: true }).click();

/** The row of the list. Its status is the value of a menu, whose text has every status. */
export const rowOf = (page: Page, title: string) => page.locator("tr").filter({ hasText: title });
export const statusOf = (page: Page, title: string) =>
  rowOf(page, title).getByRole("combobox", { name: /^Змінити статус/ });

/** On a phone the filters are behind a button. */
export async function openFilters(page: Page) {
  const toggle = page.getByRole("button", { name: /^Фільтри/ });
  if (await toggle.isVisible()) await toggle.click();
}

/** Holds back the first answer that contains `procedure` until release() is called. */
export async function holdFirstAnswer(page: Page, procedure: string) {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  let first = true;
  await page.route(`**/api/trpc/**${procedure}**`, async (route) => {
    if (!first) return route.continue();
    first = false;
    const response = await route.fetch();
    await held;
    // The page may have dropped this request by now.
    await route.fulfill({ response }).catch(() => undefined);
  });
  return release;
}

/** Holds back the scripts of the page, as a slow connection does, until release() is called. */
export async function holdScripts(page: Page) {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/_next/static/**/*.js", async (route) => {
    await held;
    await route.continue();
  });
  return release;
}
