import { parsePage } from "@/lib/catalog";
export interface CatalogState {
  query: string;
  category: string;
  page: number;
  sort: string;
}
export const initialCatalogState: CatalogState = {
  query: "",
  category: "all",
  page: 1,
  sort: "newest",
};
export function readCatalogState(
  params: URLSearchParams,
  categories: readonly string[],
  allowPopular: boolean,
): CatalogState {
  const category = params.get("category") ?? "all";
  return {
    query: (params.get("q") ?? "").slice(0, 200),
    category: categories.includes(category) ? category : "all",
    page: parsePage(params.get("page")),
    sort:
      allowPopular && params.get("sort") === "popular" ? "popular" : "newest",
  };
}
