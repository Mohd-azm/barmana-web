"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { persianNumber } from "@/lib/catalog";
export function Pagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  if (pages < 2) return null;
  const numbers = Array.from(
    new Set([
      1,
      ...Array.from({ length: 5 }, (_, i) => page - 2 + i).filter(
        (n) => n > 1 && n < pages,
      ),
      pages,
    ]),
  ).sort((a, b) => a - b);
  return (
    <nav className="pagination" aria-label="صفحه‌بندی نتایج">
      <button
        className="icon-button"
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label="صفحه قبل"
      >
        <ChevronRight size={18} aria-hidden="true" />
      </button>
      {numbers.map((n, i) => (
        <span key={n}>
          {i > 0 && n - numbers[i - 1] > 1 && (
            <span className="pagination__gap" aria-hidden="true">
              …
            </span>
          )}
          <button
            type="button"
            aria-label={`صفحه ${persianNumber(n)}`}
            aria-current={page === n ? "page" : undefined}
            onClick={() => onChange(n)}
          >
            {persianNumber(n)}
          </button>
        </span>
      ))}
      <button
        className="icon-button"
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= pages}
        aria-label="صفحه بعد"
      >
        <ChevronLeft size={18} aria-hidden="true" />
      </button>
    </nav>
  );
}
