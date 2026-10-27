import { normalizeDigits } from "@/lib/contact";

export function normalizePersian(value: string): string {
  return normalizeDigits(value)
    .normalize("NFKC")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[\s\u200c\u200d]+/g, " ")
    .trim()
    .toLocaleLowerCase("fa-IR");
}
export function matchesSearch(query: string, ...fields: string[]): boolean {
  const terms = normalizePersian(query.slice(0, 200))
    .split(" ")
    .filter(Boolean);
  const text = normalizePersian(fields.join(" "));
  return terms.every((term) => text.includes(term));
}
export function paginate<T>(
  items: readonly T[],
  requestedPage: number,
  pageSize: number,
) {
  const size = Math.max(1, Math.floor(pageSize));
  const pages = Math.ceil(items.length / size);
  const page = Math.min(
    Math.max(1, Number.isFinite(requestedPage) ? Math.floor(requestedPage) : 1),
    Math.max(1, pages),
  );
  return {
    items: items.slice((page - 1) * size, page * size),
    page,
    pages,
    total: items.length,
  };
}
export function parsePage(value: string | null | undefined) {
  const normalized = normalizeDigits(value ?? "1");
  return /^\d{1,6}$/.test(normalized) ? Math.max(1, Number(normalized)) : 1;
}
export const persianNumber = (value: number) =>
  new Intl.NumberFormat("fa-IR").format(value);
export function formatDate(value: string) {
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "long",
    timeZone: "Asia/Tehran",
  }).format(new Date(value));
}
