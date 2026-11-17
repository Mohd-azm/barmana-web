import { readFile } from "node:fs/promises";
/** One private credential source, no password or session material on stdout. */
export class EditorialCms {
  readonly origin = "https://bog.co.ir";
  readonly credentialPath =
    "C:/Users/Administrator/.codex/private/barmana-editorial/cms-credentials.json";
  private cookie = "";
  private csrf = "";
  actor = "";
  async request<T>(
    path: string,
    method = "GET",
    body?: unknown,
    timeout = 25000,
  ): Promise<T> {
    if (
      /^[\/\\]|[\r\n#\\]/.test(path) ||
      path.split("?")[0].split("/").includes("..")
    )
      throw Error("Invalid CMS API path.");
    const multipart = body instanceof FormData;
    const r = await fetch(this.origin + "/api/admin/" + path, {
      method,
      headers: {
        Origin: this.origin,
        ...(this.cookie ? { Cookie: this.cookie } : {}),
        ...(this.csrf ? { "X-CSRF-Token": this.csrf } : {}),
        ...(!multipart && body !== undefined
          ? { "Content-Type": "application/json" }
          : {}),
      },
      body:
        body === undefined
          ? undefined
          : multipart
            ? body
            : JSON.stringify(body),
      redirect: "error",
      signal: AbortSignal.timeout(multipart ? 45000 : timeout),
    });
    if (path === "login" && r.ok)
      this.cookie = (r.headers.get("set-cookie") || "").split(";")[0];
    let data: Record<string, unknown>;
    try {
      data = await r.json();
    } catch {
      throw Error(`CMS returned an invalid response (${r.status}).`);
    }
    if (!r.ok)
      throw Error(
        `CMS ${path.split("?")[0]} failed (${r.status})${typeof data.error === "string" ? ": " + data.error.replace(/[\r\n]/g, " ").slice(0, 500) : ""}`,
      );
    return data as T;
  }
  async login() {
    let c: { username: string; password: string };
    try {
      c = JSON.parse(await readFile(this.credentialPath, "utf8"));
    } catch {
      throw Error("Private CMS credentials could not be read.");
    }
    if (c.username !== "administrator" || typeof c.password !== "string")
      throw Error("Private CMS credentials are missing.");
    try {
      await this.request("login", "POST", c);
    } finally {
      c.password = "";
    }
    const me = await this.request<{
      user: { id: string; mustChangePassword: boolean };
      csrfToken: string;
    }>("me");
    if (me.user.mustChangePassword)
      throw Error(
        "The owner must complete the existing first-login password change; this helper never changes it.",
      );
    this.actor = me.user.id;
    this.csrf = me.csrfToken;
  }
  async close() {
    try {
      if (this.cookie) await this.request("logout", "POST", {});
    } catch {
      console.error(
        "CMS logout could not be verified; session expiry remains enforced.",
      );
    } finally {
      this.cookie = "";
      this.csrf = "";
      this.actor = "";
    }
  }
}
