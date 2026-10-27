"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { readCatalogState, type CatalogState } from "@/lib/catalog-state";
export type { CatalogState } from "@/lib/catalog-state";
export function useCatalogState(
  initial: CatalogState,
  categories: readonly string[],
  allowPopular = false,
) {
  const urlParams = useSearchParams()?.toString() ?? null;
  const [previousParams, setPreviousParams] = useState(urlParams);
  const [state, setState] = useState(initial);
  // Keep filters synchronized with Next Link navigation and browser history.
  if (urlParams !== previousParams) {
    setPreviousParams(urlParams);
    if (urlParams !== null)
      setState(
        readCatalogState(
          new URLSearchParams(urlParams),
          categories,
          allowPopular,
        ),
      );
  }
  useEffect(() => {
    const restore = () =>
      setState(
        readCatalogState(
          new URLSearchParams(window.location.search),
          categories,
          allowPopular,
        ),
      );
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [categories, allowPopular]);
  function update(patch: Partial<CatalogState>) {
    const next = { ...state, ...patch, page: patch.page ?? 1 };
    setState(next);
    const params = new URLSearchParams();
    if (next.query) params.set("q", next.query);
    if (next.category !== "all") params.set("category", next.category);
    if (next.sort !== "newest") params.set("sort", next.sort);
    if (next.page > 1) params.set("page", String(next.page));
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${params.size ? `?${params}` : ""}`,
    );
  }
  return [state, update] as const;
}
