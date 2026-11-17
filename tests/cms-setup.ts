import { randomBytes } from "node:crypto";
import { resolve, sep } from "node:path";
import { mkdir } from "node:fs/promises";
import { database, closeDatabase } from "../src/server/cms/database";
import { createAdministrator, passwordHash } from "../src/server/cms/auth";
export default async function setup() {
  const directory = process.env.CMS_TEST_DATA_DIR!;
  if (!resolve(directory).startsWith(resolve(".cache") + sep + "cms-e2e"))
    throw new Error("CMS tests must use an isolated cache database.");
  process.env.CMS_DATA_DIR = directory;
  await mkdir(directory, { recursive: true });
  const password = randomBytes(30).toString("base64url"),
    finalPassword = randomBytes(30).toString("base64url");
  process.env.CMS_TEST_PASSWORD = password;
  process.env.CMS_TEST_FINAL_PASSWORD = finalPassword;
  if (!database().prepare("SELECT id FROM users").get())
    await createAdministrator("cms-test-admin", "مدیر آزمون CMS", password);
  else {
    database()
      .prepare("UPDATE users SET password_hash=?,must_change_password=1")
      .run(await passwordHash(password));
    database().exec("DELETE FROM sessions; DELETE FROM login_limits;");
  }
  closeDatabase();
}
