import { test as setup, expect } from "@playwright/test";
import path from "node:path";
import fs from "node:fs";
import {
  BASE,
  TEST_PASSWORD,
  psql,
  register,
  writeUsers,
  type PersistedUsers,
} from "./helpers";

const AUTH_DIR = path.join(process.cwd(), "playwright/.auth");
const ADMIN_STATE = path.join(AUTH_DIR, "admin.json");
const MEMBER_STATE = path.join(AUTH_DIR, "member.json");
const FRESH_FLAG = path.join(AUTH_DIR, "ready");

/**
 * Registers two fresh users via the UI, one of them becomes an admin, and
 * saves their sessions, so that other tests do not have to register again.
 *
 * Registration always gives the role `member`, and only an admin can change
 * roles in the app. So the first admin is made in the database.
 */
setup("register admin + member users", async ({ browser }) => {
  fs.mkdirSync(AUTH_DIR, { recursive: true });

  const timestamp = Date.now();
  const admin = {
    name: "QA Admin",
    email: `admin.${timestamp}@playwright.test`,
    password: TEST_PASSWORD,
    role: "admin" as const,
  };
  const member = {
    name: "QA Member",
    email: `member.${timestamp}@playwright.test`,
    password: TEST_PASSWORD,
    role: "member" as const,
  };

  // ---- Register admin ---------------------------------------------------
  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await register(adminPage, admin);
  await expect(adminPage).toHaveURL(/\/uk\/calendar/);
  await adminContext.storageState({ path: ADMIN_STATE });

  // ---- Register member --------------------------------------------------
  const memberContext = await browser.newContext();
  const memberPage = await memberContext.newPage();
  await register(memberPage, member);
  await expect(memberPage).toHaveURL(/\/uk\/calendar/);
  await memberContext.storageState({ path: MEMBER_STATE });

  // ---- Promote admin via DB ---------------------------------------------
  psql(`UPDATE public.profiles SET role = 'admin' WHERE email = '${admin.email}'`);

  // Persist users for later test files.
  const users: PersistedUsers = { admin, member };
  writeUsers(users);

  fs.writeFileSync(FRESH_FLAG, new Date().toISOString());

  await adminContext.close();
  await memberContext.close();

  console.log(`[setup] admin: ${admin.email}`);
  console.log(`[setup] member: ${member.email}`);
  console.log(`[setup] BASE: ${BASE}`);
});
