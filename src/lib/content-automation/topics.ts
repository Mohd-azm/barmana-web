import { CmsValidationError } from "@/lib/cms/document";
import type { TopicInput } from "./types";
export function normalizeTopic(value: string) {
  return value
    .normalize("NFKC")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\s\u200c]+/g, " ")
    .trim()
    .toLowerCase();
}
function csvRows(text: string) {
  const rows: string[][] = [];
  let row: string[] = [],
    cell = "",
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (!cell || quoted) quoted = !quoted;
      else throw new CmsValidationError("قالب CSV معتبر نیست.");
    } else if (c === "," && !quoted) {
      row.push(cell);
      cell = "";
    } else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (quoted) throw new CmsValidationError("نقل‌قول CSV بسته نشده است.");
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}
export function parseTopics(
  text: string,
  format: "txt" | "csv" | "json",
): TopicInput[] {
  if (typeof text !== "string" || text.length > 256000)
    throw new CmsValidationError(
      "فایل موضوعات باید کمتر از ۲۵۶ کیلوبایت باشد.",
    );
  let input: unknown;
  if (format === "json") {
    try {
      input = JSON.parse(text);
    } catch {
      throw new CmsValidationError("JSON معتبر نیست.");
    }
  } else if (format === "csv") {
    const [headers, ...rows] = csvRows(text.replace(/^\uFEFF/, ""));
    if (!headers || !headers.includes("title") || !headers.includes("language"))
      throw new CmsValidationError(
        "CSV به ستون‌های title و language نیاز دارد.",
      );
    input = rows.map((row) =>
      Object.fromEntries(headers.map((key, i) => [key, row[i] || ""])),
    );
  } else if (format === "txt") {
    let day = 0;
    input = text
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .flatMap((line) => {
        const number = line.trim().match(/^روز\s+(\d+)$/);
        if (number) {
          day = Number(number[1]);
          return [];
        }
        const match = line.match(/^\s*(فارسی|English):\s*(.+)$/);
        if (!match) {
          if (line.trim())
            throw new CmsValidationError(
              "هر عنوان باید با فارسی: یا English: مشخص شود.",
            );
          return [];
        }
        return [
          {
            title: match[2],
            language: match[1] === "فارسی" ? "fa" : "en",
            order: day || undefined,
          },
        ];
      });
  } else throw new CmsValidationError("قالب فایل پشتیبانی نمی‌شود.");
  if (!Array.isArray(input) || !input.length || input.length > 500)
    throw new CmsValidationError(
      "در هر بار دریافت، بین ۱ تا ۵۰۰ عنوان وارد کنید.",
    );
  const seen = new Set<string>();
  return input.map((item: unknown) => {
    if (!item || typeof item !== "object" || Array.isArray(item))
      throw new CmsValidationError("ساختار عنوان معتبر نیست.");
    const r = item as Record<string, unknown>;
    if (
      typeof r.title !== "string" ||
      r.title.trim().length < 8 ||
      r.title.length > 250 ||
      !["fa", "en"].includes(String(r.language)) ||
      /[\u0000-\u001f\u202a-\u202e]/.test(r.title)
    )
      throw new CmsValidationError("عنوان و زبان هر ردیف را بررسی کنید.");
    const key = String(r.language) + normalizeTopic(r.title);
    if (seen.has(key))
      throw new CmsValidationError("فایل دارای عنوان تکراری است.");
    seen.add(key);
    const order =
      r.order === undefined || r.order === "" ? undefined : Number(r.order);
    if (
      order !== undefined &&
      (!Number.isInteger(order) || order < 1 || order > 10000)
    )
      throw new CmsValidationError("ترتیب انتشار معتبر نیست.");
    return {
      title: r.title.trim(),
      language: r.language as "fa" | "en",
      ...(typeof r.category === "string" && r.category.trim()
        ? { category: r.category.trim().slice(0, 100) }
        : {}),
      ...(order ? { order } : {}),
    };
  });
}
