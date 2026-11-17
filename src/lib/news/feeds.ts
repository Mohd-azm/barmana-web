import { XMLParser, XMLValidator } from "fast-xml-parser";
import { CmsValidationError } from "@/lib/cms/document";
import { canonicalNewsSource } from "./validation";
export interface FeedItem {
  title: string;
  url: string;
  summary: string;
  publishedAt: string;
}
function plain(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "object")
    return plain((value as Record<string, unknown>)["#text"]);
  return String(value)
    .replace(/<[^>]{0,2000}>/g, " ")
    .replace(/&#(?:x([0-9a-f]{1,6})|(\d{1,7}));/gi, (_, hex, dec) => {
      const n = hex ? parseInt(hex, 16) : Number(dec);
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : " ";
    })
    .replace(
      /&(?:amp|quot|apos|lt|gt|nbsp);/g,
      (e) =>
        ({
          "&amp;": "&",
          "&quot;": '"',
          "&apos;": "'",
          "&lt;": "<",
          "&gt;": ">",
          "&nbsp;": " ",
        })[e] || " ",
    )
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
const array = (v: unknown): Record<string, unknown>[] =>
  !v
    ? []
    : ((Array.isArray(v) ? v : [v]).filter(
        (x) => x && typeof x === "object",
      ) as Record<string, unknown>[]);
export function parseNewsFeed(
  xml: string,
  base: string,
  now = Date.now(),
): { items: FeedItem[]; invalid: number } {
  if (
    Buffer.byteLength(xml, "utf8") > 2000000 ||
    /<!DOCTYPE|<!ENTITY/i.test(xml) ||
    XMLValidator.validate(xml) !== true
  )
    throw new CmsValidationError("خوراک XML معتبر و امن نیست.");
  const parsed = new XMLParser({
    ignoreAttributes: false,
    removeNSPrefix: true,
    parseTagValue: false,
    processEntities: false,
    htmlEntities: false,
    ignoreDeclaration: true,
    trimValues: true,
    maxNestedTags: 40,
  }).parse(xml);
  const rows = parsed.rss
    ? array(parsed.rss.channel?.item)
    : array(parsed.feed?.entry);
  if (!parsed.rss && !parsed.feed)
    throw new CmsValidationError("قالب خوراک RSS یا Atom نیست.");
  const items: FeedItem[] = [],
    seen = new Set<string>();
  let invalid = 0;
  for (const r of rows) {
    try {
      const title = plain(r.title).slice(0, 500),
        links = array(r.link),
        atom = links.find((l) => !l["@_rel"] || l["@_rel"] === "alternate"),
        rawLink = typeof r.link === "string" ? r.link : atom?.["@_href"];
      const url = canonicalNewsSource(new URL(plain(rawLink), base).href),
        date = plain(r.pubDate || r.published || r.updated || r.date),
        at = Date.parse(date);
      if (!title || !rawLink || !Number.isFinite(at) || at > now + 300000) {
        invalid++;
        continue;
      }
      if (seen.has(url)) continue;
      seen.add(url);
      items.push({
        title,
        url,
        summary: plain(r.description || r.summary).slice(0, 2000),
        publishedAt: new Date(at).toISOString(),
      });
    } catch {
      invalid++;
    }
  }
  return { items, invalid };
}
