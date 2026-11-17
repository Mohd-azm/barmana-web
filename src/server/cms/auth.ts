import {
  randomBytes,
  randomUUID,
  createHash,
  timingSafeEqual,
} from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import { cookies } from "next/headers";
import { database, securityEvent, transaction } from "./database";
import { CmsValidationError } from "@/lib/cms/document";
import type { CmsUser } from "@/lib/cms/types";

const lifetime = 8 * 60 * 60;
export const sessionCookie = "barmana_admin";
const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");
export const passwordHash = (password: string) =>
  hash(password, {
    algorithm: 2,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
    outputLen: 32,
  });
export function secureCookie() {
  // Plain HTTP is an explicit loopback-only development option, never inferred from forwarded headers.
  const origin = process.env.CMS_ORIGIN || "";
  return !(
    process.env.CMS_ALLOW_LOCAL_HTTP === "true" &&
    /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin)
  );
}
export function checkOrigin(request: Request) {
  const allowed =
    process.env.CMS_ORIGIN ||
    (process.env.NODE_ENV !== "production"
      ? new URL(request.url).origin
      : process.env.SITE_URL || "https://bog.co.ir");
  if (
    request.headers.get("origin") !== allowed ||
    request.headers.get("sec-fetch-site") === "cross-site"
  )
    throw new CmsValidationError("درخواست از این مبدأ مجاز نیست.", 403);
}
export function equalSecret(a: string, b: string) {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
export async function createAdministrator(
  username: string,
  displayName: string,
  password: string,
) {
  if (
    !/^[a-z0-9._-]{3,50}$/.test(username) ||
    password.length < 20 ||
    password.length > 128 ||
    !displayName.trim()
  )
    throw new Error("Invalid administrator input");
  if (database().prepare("SELECT id FROM users LIMIT 1").get())
    throw new Error(
      "An administrator already exists; use the recovery command.",
    );
  const passwordDigest = await passwordHash(password),
    id = randomUUID();
  database()
    .prepare("INSERT INTO users VALUES(?,?,?,?,1,?)")
    .run(
      id,
      username,
      displayName.slice(0, 100),
      passwordDigest,
      new Date().toISOString(),
    );
  securityEvent("administrator_created", id);
  return id;
}
function rateLimit(key: string, limit: number) {
  const db = database(),
    now = Date.now();
  db.prepare("DELETE FROM login_limits WHERE expires_at < ?").run(now);
  const row = db
    .prepare("SELECT attempts FROM login_limits WHERE key=?")
    .get(key);
  if (Number(row?.attempts ?? 0) >= limit)
    throw new CmsValidationError(
      "تلاش‌های ورود بیش از حد مجاز است؛ ۱۵ دقیقه دیگر دوباره تلاش کنید.",
      429,
    );
  db.prepare(
    "INSERT INTO login_limits VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1",
  ).run(key, now + 900000);
}
let activeHashes = 0;
export async function login(username: string, password: string) {
  if (
    !/^[a-z0-9._-]{3,50}$/.test(username) ||
    typeof password !== "string" ||
    password.length > 128
  )
    throw new CmsValidationError("نام کاربری یا رمز عبور صحیح نیست.", 401);
  rateLimit("login-global", 50);
  rateLimit(`account-${digest(username)}`, 8);
  if (activeHashes >= 2)
    throw new CmsValidationError(
      "سامانه مشغول است؛ کمی بعد دوباره تلاش کنید.",
      429,
    );
  const row = database()
    .prepare("SELECT * FROM users WHERE username=?")
    .get(username);
  activeHashes++;
  let valid = false;
  try {
    if (row) valid = await verify(String(row.password_hash), password);
    else await passwordHash(password || randomBytes(16).toString("hex"));
  } finally {
    activeHashes--;
  }
  if (!row || !valid) {
    securityEvent("login_failed");
    throw new CmsValidationError("نام کاربری یا رمز عبور صحیح نیست.", 401);
  }
  database()
    .prepare("DELETE FROM login_limits WHERE key=?")
    .run(`account-${digest(username)}`);
  securityEvent("login_success", String(row.id));
  return createSession(String(row.id));
}
export function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url"),
    csrfToken = randomBytes(32).toString("base64url"),
    expires = Date.now() + lifetime * 1000;
  database()
    .prepare("DELETE FROM sessions WHERE expires_at < ?")
    .run(Date.now());
  database()
    .prepare("INSERT INTO sessions VALUES(?,?,?,?)")
    .run(digest(token), userId, csrfToken, expires);
  return { token, csrfToken, expires };
}
export async function setSessionCookie(token: string) {
  (await cookies()).set(sessionCookie, token, {
    httpOnly: true,
    secure: secureCookie(),
    sameSite: "strict",
    path: "/",
    maxAge: lifetime,
  });
}
export function sessionForToken(
  token: string | undefined,
): { user: CmsUser; csrfToken: string } | null {
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const row = database()
    .prepare(
      "SELECT u.id,u.username,u.display_name,u.must_change_password,s.csrf_token FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?",
    )
    .get(digest(token), Date.now());
  return row
    ? {
        user: {
          id: String(row.id),
          username: String(row.username),
          displayName: String(row.display_name),
          mustChangePassword: Boolean(row.must_change_password),
        },
        csrfToken: String(row.csrf_token),
      }
    : null;
}
export async function currentSession() {
  return sessionForToken((await cookies()).get(sessionCookie)?.value);
}
export async function requireSession(
  request?: Request,
  allowPasswordChange = false,
) {
  const session = await currentSession();
  if (!session) throw new CmsValidationError("برای ادامه وارد پنل شوید.", 401);
  if (!allowPasswordChange && session.user.mustChangePassword)
    throw new CmsValidationError("ابتدا رمز عبور اولیه را تغییر دهید.", 403);
  if (request && !["GET", "HEAD"].includes(request.method)) {
    checkOrigin(request);
    if (
      !equalSecret(request.headers.get("x-csrf-token") || "", session.csrfToken)
    )
      throw new CmsValidationError(
        "اعتبار درخواست منقضی شده است؛ صفحه را تازه کنید.",
        403,
      );
  }
  return session;
}
export async function logout() {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (token)
    database()
      .prepare("DELETE FROM sessions WHERE token_hash=?")
      .run(digest(token));
  (await cookies()).set(sessionCookie, "", {
    httpOnly: true,
    secure: secureCookie(),
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}
export async function changePassword(
  userId: string,
  current: string,
  password: string,
) {
  if (
    typeof password !== "string" ||
    password.length < 16 ||
    password.length > 128 ||
    password === current ||
    !/[\p{L}]/u.test(password) ||
    !/[^\p{L}]/u.test(password)
  )
    throw new CmsValidationError(
      "رمز جدید باید ۱۶ تا ۱۲۸ نویسه، شامل حروف و عدد یا نشانه و متفاوت از رمز قبلی باشد.",
    );
  if (typeof current !== "string" || current.length > 128)
    throw new CmsValidationError("رمز فعلی معتبر نیست.");
  rateLimit(`password-${userId}`, 8);
  const row = database()
    .prepare("SELECT password_hash FROM users WHERE id=?")
    .get(userId);
  if (!row || !(await verify(String(row.password_hash), current)))
    throw new CmsValidationError("رمز فعلی صحیح نیست.");
  const encoded = await passwordHash(password);
  transaction(() => {
    database()
      .prepare(
        "UPDATE users SET password_hash=?,must_change_password=0 WHERE id=?",
      )
      .run(encoded, userId);
    database().prepare("DELETE FROM sessions WHERE user_id=?").run(userId);
  });
  securityEvent("password_changed", userId);
  return createSession(userId);
}
