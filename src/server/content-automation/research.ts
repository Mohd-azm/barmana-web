import { lookup } from "node:dns/promises";
import { get } from "node:https";
import { BlockList, isIP } from "node:net";
import { createHash } from "node:crypto";
import { safePublicHttpsUrl } from "@/lib/project-website";
import { AutomationError } from "./provider";
import type { SourceEvidence } from "@/lib/content-automation/types";
const blockedV4 = new BlockList(),
  blockedV6 = new BlockList(),
  globalV6 = new BlockList();
globalV6.addSubnet("2000::", 3, "ipv6");
for (const [ip, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.168.0.0", 16],
  ["100.64.0.0", 10],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const)
  blockedV4.addSubnet(ip, prefix, "ipv4");
for (const [ip, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
  ["::ffff:0:0", 96],
  ["64:ff9b::", 96],
  ["2001:db8::", 32],
  ["2001::", 32],
  ["2002::", 16],
] as const)
  blockedV6.addSubnet(ip, prefix, "ipv6");
export function publicAddress(address: string) {
  const family = isIP(address);
  return Boolean(
    family &&
    (family === 4 || globalV6.check(address, "ipv6")) &&
    !(family === 4
      ? blockedV4.check(address, "ipv4")
      : blockedV6.check(address, "ipv6")),
  );
}
export async function fetchReference(
  value: string,
  redirects = 0,
): Promise<SourceEvidence> {
  const safe = safePublicHttpsUrl(value);
  if (!safe || redirects > 3)
    throw new AutomationError(
      "source_url",
      "نشانی منبع عمومی HTTPS معتبر نیست.",
    );
  const url = new URL(safe);
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const addresses = await Promise.race([
    lookup(url.hostname, { all: true }),
    new Promise<never>((_, reject) => {
      timeout = setTimeout(
        () =>
          reject(
            new AutomationError("source_dns", "بررسی DNS منبع کامل نشد.", true),
          ),
        10000,
      );
    }),
  ]).finally(() => clearTimeout(timeout));
  if (!addresses.length || addresses.some((a) => !publicAddress(a.address)))
    throw new AutomationError(
      "source_network",
      "دسترسی به نشانی خصوصی یا محلی مجاز نیست.",
    );
  const address = addresses[0];
  const result = await new Promise<{
    status: number;
    location?: string;
    body: string;
  }>((resolve, reject) => {
    const request = get(
      url,
      {
        family: address.family,
        servername: url.hostname,
        lookup: (_host, _options, callback) =>
          callback(null, address.address, address.family),
        headers: {
          "User-Agent":
            "BarmanaEditorialSourceVerifier/1.0 (+https://bog.co.ir)",
          Accept: "text/html,text/plain,application/json",
          "Accept-Encoding": "identity",
        },
      },
      (response) => {
        const status = response.statusCode || 0;
        if (status >= 300 && status < 400) {
          response.resume();
          resolve({ status, location: response.headers.location, body: "" });
          return;
        }
        if (
          status !== 200 ||
          !/^(?:text\/(?:html|plain|markdown)|application\/json)/i.test(
            response.headers["content-type"] || "",
          ) ||
          !["identity", undefined].includes(
            response.headers["content-encoding"],
          )
        ) {
          response.destroy();
          reject(
            new AutomationError(
              "source_status",
              `منبع محتوای قابل بررسی ارائه نکرد (${status}).`,
              status >= 500,
            ),
          );
          return;
        }
        let length = 0;
        const chunks: Buffer[] = [];
        response.on("data", (chunk: Buffer) => {
          length += chunk.length;
          if (length > 2000000) {
            response.destroy();
            reject(
              new AutomationError(
                "source_size",
                "حجم منبع بیش از حد مجاز است.",
              ),
            );
          } else chunks.push(chunk);
        });
        response.on("end", () =>
          resolve({ status, body: Buffer.concat(chunks).toString("utf8") }),
        );
        response.on("error", () =>
          reject(
            new AutomationError(
              "source_network",
              "دریافت منبع کامل نشد.",
              true,
            ),
          ),
        );
      },
    );
    const deadline = setTimeout(
      () => request.destroy(new Error("source deadline")),
      20000,
    );
    request.once("close", () => clearTimeout(deadline));
    request.setTimeout(12000, () => request.destroy(new Error("deadline")));
    request.on("error", () =>
      reject(
        new AutomationError(
          "source_network",
          "اتصال امن به منبع کامل نشد.",
          true,
        ),
      ),
    );
  });
  if (result.location)
    return fetchReference(new URL(result.location, url).href, redirects + 1);
  const clean = (html: string) =>
    html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, " ")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&(?:nbsp|amp|quot|lt|gt);/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  const title = clean(
      result.body.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] || url.hostname,
    ).slice(0, 250),
    excerpt = clean(result.body).slice(0, 24000);
  if (excerpt.length < 200)
    throw new AutomationError("source_empty", "متن منبع برای بررسی کافی نیست.");
  return {
    url: url.href,
    title,
    excerpt,
    checkedAt: new Date().toISOString(),
    digest: createHash("sha256").update(excerpt).digest("hex"),
  };
}
