import { SiteLink } from "@/components/ui/site-link";
import { ChevronLeft, ChevronRight } from "lucide-react";
export function PaginationLinks({
  page,
  pages,
  href,
  language = "fa",
}: {
  page: number;
  pages: number;
  href: (page: number) => string;
  language?: "fa" | "en";
}) {
  if (pages < 2) return null;
  const en = language === "en",
    numbers = [
      ...new Set([
        1,
        ...Array.from({ length: 5 }, (_, i) => page - 2 + i).filter(
          (n) => n > 1 && n < pages,
        ),
        pages,
      ]),
    ].sort((a, b) => a - b);
  return (
    <nav
      className="pagination"
      aria-label={en ? "Result pages" : "صفحه‌بندی نتایج"}
    >
      {page > 1 ? (
        <SiteLink
          className="icon-button"
          href={href(page - 1)}
          aria-label={en ? "Previous page" : "صفحه قبل"}
        >
          {en ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
        </SiteLink>
      ) : (
        <span className="icon-button" aria-disabled="true">
          {en ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
        </span>
      )}
      {numbers.map((n, i) => (
        <span key={n}>
          {i > 0 && n - numbers[i - 1] > 1 && (
            <span className="pagination__gap" aria-hidden="true">
              …
            </span>
          )}
          <SiteLink
            className={`pagination__page ${n === page ? "is-active" : ""}`}
            href={href(n)}
            aria-current={n === page ? "page" : undefined}
            aria-label={
              en
                ? `Page ${n}`
                : `صفحه ${new Intl.NumberFormat("fa-IR").format(n)}`
            }
          >
            {new Intl.NumberFormat(en ? "en-GB" : "fa-IR").format(n)}
          </SiteLink>
        </span>
      ))}
      {page < pages ? (
        <SiteLink
          className="icon-button"
          href={href(page + 1)}
          aria-label={en ? "Next page" : "صفحه بعد"}
        >
          {en ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </SiteLink>
      ) : (
        <span className="icon-button" aria-disabled="true">
          {en ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </span>
      )}
    </nav>
  );
}
