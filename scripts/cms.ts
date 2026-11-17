import { readFileSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve, isAbsolute } from "node:path";
import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import { backup } from "node:sqlite";
import {
  database,
  closeDatabase,
  securityEvent,
  transaction,
} from "../src/server/cms/database";
import {
  createAdministrator,
  passwordHash,
} from "../src/server/cms/credentials";
import { rollbackEmptyAutomation } from "../src/server/content-automation/migration";
import { rollbackEmptyNews } from "../src/server/news/migration";

async function main() {
  const [command, outputPath] = process.argv.slice(2);
  if (command === "migrate") {
    database();
    console.log("CMS migrations 1, 2 and 3 applied or already current.");
  } else if (command === "bootstrap" || command === "reset-password") {
    // Input is supplied on stdin; secrets never appear in command arguments or stdout.
    const input = JSON.parse(readFileSync(0, "utf8") || "{}");
    const username = String(input.username || "administrator"),
      password = randomBytes(30).toString("base64url");
    if (
      !outputPath ||
      !isAbsolute(outputPath) ||
      resolve(outputPath).startsWith(resolve(process.cwd()))
    )
      throw new Error(
        "Credentials output must be an absolute private path outside the project.",
      );
    if (existsSync(outputPath))
      throw new Error(
        "Refusing to overwrite an existing private credential file.",
      );
    if (command === "bootstrap")
      await createAdministrator(
        username,
        String(input.displayName || "مدیر محتوای بارمانا"),
        password,
      );
    else {
      const row = database()
        .prepare("SELECT id FROM users WHERE username=?")
        .get(username);
      if (!row) throw new Error("Administrator not found");
      const encoded = await passwordHash(password);
      transaction(() => {
        database()
          .prepare(
            "UPDATE users SET password_hash=?,must_change_password=1 WHERE id=?",
          )
          .run(encoded, String(row.id));
        database()
          .prepare("DELETE FROM sessions WHERE user_id=?")
          .run(String(row.id));
      });
      securityEvent("password_recovered", String(row.id));
    }
    mkdirSync(dirname(outputPath), { recursive: true, mode: 0o700 });
    writeFileSync(
      outputPath,
      `Barmana CMS — private initial credentials\nUsername: ${username}\nPassword: ${password}\nChange this password at first login. Do not commit or share this file.\n`,
      { mode: 0o600, flag: "wx" },
    );
    if (process.platform === "win32")
      execFileSync(
        "icacls.exe",
        [
          outputPath,
          "/inheritance:r",
          "/grant:r",
          `${process.env.USERDOMAIN}\\${process.env.USERNAME}:(F)`,
          "SYSTEM:(F)",
        ],
        { stdio: "ignore", windowsHide: true },
      );
    console.log(
      "Administrator prepared; private credential file written; first-login password change required.",
    );
  } else if (command === "backup") {
    if (!outputPath || !isAbsolute(outputPath) || existsSync(outputPath))
      throw new Error("Provide a new absolute backup filename.");
    mkdirSync(dirname(outputPath), { recursive: true, mode: 0o700 });
    await backup(database(), outputPath);
    console.log(
      "Consistent SQLite backup created. Back up the media directory separately.",
    );
  } else if (command === "rollback-news-empty") {
    rollbackEmptyNews(database());
    console.log(
      "Empty news migration rolled back; existing articles and users preserved.",
    );
  } else if (command === "rollback-automation-empty") {
    rollbackEmptyAutomation(database());
    console.log(
      "Empty automation migration rolled back; existing CMS records preserved.",
    );
  } else if (command === "rollback-empty") {
    const db = database();
    for (const table of ["articles", "media", "users", "taxonomy"])
      if (Number(db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get()!.n))
        throw new Error(
          "Rollback refused: the CMS contains data. Restore a verified backup instead.",
        );
    rollbackEmptyAutomation(db);
    transaction(() => {
      for (const table of [
        "article_revisions",
        "slug_claims",
        "article_media",
        "article_tags",
        "articles",
        "media",
        "taxonomy",
        "sessions",
        "login_limits",
        "security_events",
        "users",
      ])
        db.exec(`DROP TABLE ${table}`);
      db.exec("DELETE FROM cms_migrations WHERE version=1");
    });
    console.log(
      "Empty migration rolled back; no populated database may be rolled back by this command.",
    );
  } else
    throw new Error(
      "Usage: cms migrate | bootstrap /private/credentials.txt | reset-password /private/credentials.txt | backup /private/copy.sqlite | rollback-empty | rollback-automation-empty | rollback-news-empty",
    );
  closeDatabase();
}
main().catch((error) => {
  console.error(error instanceof Error ? error.message : "CMS command failed");
  closeDatabase();
  process.exitCode = 1;
});
