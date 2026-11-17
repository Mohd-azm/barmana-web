import { lookup } from "node:dns/promises";
import { get } from "node:https";
import { publicAddress } from "@/server/content-automation/research";
import { safePublicHttpsUrl } from "@/lib/project-website";

export class PublicFetchError extends Error {
  constructor(
    public code: string,
    message: string,
    public retryable = false,
  ) {
    super(message);
  }
}
/** Public DNS is checked and pinned for every HTTPS hop; TLS verification stays on. */
export async function readPublicFeed(
  value: string,
  conditional: { etag?: string | null; modified?: string | null } = {},
  redirects = 0,
): Promise<{
  url: string;
  status: number;
  body: string;
  etag: string | null;
  modified: string | null;
}> {
  const safe = safePublicHttpsUrl(value);
  if (!safe || redirects > 3)
    throw new PublicFetchError(
      "feed_url",
      "نشانی خوراک عمومی HTTPS معتبر نیست.",
    );
  const url = new URL(safe);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const addresses = await Promise.race([
    lookup(url.hostname, { all: true }),
    new Promise<never>((_, reject) => {
      timer = setTimeout(
        () =>
          reject(
            new PublicFetchError("feed_dns", "بررسی DNS منبع کامل نشد.", true),
          ),
        10000,
      );
    }),
  ]).finally(() => clearTimeout(timer));
  if (!addresses.length || addresses.some((a) => !publicAddress(a.address)))
    throw new PublicFetchError(
      "feed_private",
      "منبع نباید به شبکه خصوصی یا محلی اشاره کند.",
    );
  const address = addresses[0];
  const result = await new Promise<{
    status: number;
    body: string;
    location?: string;
    etag: string | null;
    modified: string | null;
  }>((resolve, reject) => {
    const request = get(
      url,
      {
        family: address.family,
        servername: url.hostname,
        lookup: (_h, _o, cb) => cb(null, address.address, address.family),
        headers: {
          "User-Agent": "BarmanaNewsReader/1.0 (+https://bog.co.ir)",
          Accept:
            "application/rss+xml,application/atom+xml,application/xml,text/xml",
          "Accept-Encoding": "identity",
          ...(conditional.etag ? { "If-None-Match": conditional.etag } : {}),
          ...(conditional.modified
            ? { "If-Modified-Since": conditional.modified }
            : {}),
        },
      },
      (response) => {
        const status = response.statusCode || 0,
          headers = {
            etag:
              typeof response.headers.etag === "string"
                ? response.headers.etag.slice(0, 500)
                : null,
            modified:
              typeof response.headers["last-modified"] === "string"
                ? response.headers["last-modified"].slice(0, 150)
                : null,
          };
        if (status === 304) {
          response.resume();
          resolve({ status, body: "", ...headers });
          return;
        }
        if (status >= 300 && status < 400 && response.headers.location) {
          response.resume();
          resolve({
            status,
            body: "",
            location: response.headers.location,
            ...headers,
          });
          return;
        }
        if (
          status !== 200 ||
          !/(?:application\/(?:rss\+xml|atom\+xml|xml)|text\/xml)/i.test(
            response.headers["content-type"] || "",
          ) ||
          ![undefined, "identity"].includes(
            response.headers["content-encoding"],
          )
        ) {
          response.destroy();
          reject(
            new PublicFetchError(
              "feed_status",
              `منبع خوراک XML معتبر ارائه نکرد (${status}).`,
              status >= 500 || status === 429,
            ),
          );
          return;
        }
        let bytes = 0;
        const chunks: Buffer[] = [];
        response.on("data", (chunk: Buffer) => {
          bytes += chunk.length;
          if (bytes > 2000000) {
            response.destroy();
            reject(
              new PublicFetchError("feed_size", "حجم خوراک بیش از حد امن است."),
            );
          } else chunks.push(chunk);
        });
        response.on("end", () =>
          resolve({
            status,
            body: Buffer.concat(chunks).toString("utf8"),
            ...headers,
          }),
        );
        response.on("error", () =>
          reject(
            new PublicFetchError(
              "feed_network",
              "دریافت کامل خوراک انجام نشد.",
              true,
            ),
          ),
        );
      },
    );
    const deadline = setTimeout(
      () => request.destroy(new Error("deadline")),
      20000,
    );
    request.once("close", () => clearTimeout(deadline));
    request.setTimeout(12000, () => request.destroy(new Error("timeout")));
    request.on("error", () =>
      reject(
        new PublicFetchError(
          "feed_network",
          "اتصال امن به خوراک کامل نشد.",
          true,
        ),
      ),
    );
  });
  if (result.location)
    return readPublicFeed(
      new URL(result.location, url).href,
      {},
      redirects + 1,
    );
  return {
    url: url.href,
    status: result.status,
    body: result.body,
    etag: result.etag,
    modified: result.modified,
  };
}
