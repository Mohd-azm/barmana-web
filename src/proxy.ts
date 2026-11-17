import { NextResponse, type NextRequest } from "next/server";
import { publicResolution } from "@/server/cms/articles";
import { reservedSlugs, articlePath } from "@/lib/cms/slug";
import { cmsRedirectOrigin } from "@/server/cms/config";
export function proxy(request: NextRequest) {
  let path: string;
  try {
    path = decodeURIComponent(request.nextUrl.pathname);
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const parts = path.split("/").filter(Boolean),
    legacy = parts.length === 2 && parts[0] === "blog",
    news = parts.length === 2 && parts[0] === "news",
    slug = legacy || news ? parts[1] : parts[0];
  if (
    !slug ||
    (!legacy && !news && reservedSlugs.has(slug)) ||
    slug.includes(".") ||
    slug.length > 160
  )
    return NextResponse.next();
  const resolution = publicResolution(slug);
  if (resolution.gone)
    return new NextResponse("این مقاله بایگانی یا حذف شده است.", {
      status: 410,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Robots-Tag": "noindex",
        "Cache-Control": "no-store",
      },
    });
  if (
    resolution.redirect ||
    (legacy && resolution.article) ||
    (!news && resolution.article?.kind === "news")
  )
    return NextResponse.redirect(
      new URL(
        articlePath(resolution.redirect || slug, resolution.article?.kind),
        cmsRedirectOrigin(),
      ),
      301,
    );
  return NextResponse.next();
}
export const config = { matcher: ["/:slug", "/blog/:slug", "/news/:slug"] };
