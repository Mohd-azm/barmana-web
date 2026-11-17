import { notFound } from "next/navigation";
import { CmsArticleView } from "@/components/blog/cms-article";
import {
  allPublicArticles,
  cmsArticleMetadata,
  resolveArticle,
} from "@/server/cms/public";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    { article } = resolveArticle(slug);
  return article
    ? cmsArticleMetadata(article)
    : { robots: { index: false, follow: false } };
}
export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    { article } = resolveArticle(slug);
  if (!article) notFound();
  const related = allPublicArticles()
    .filter(
      (a) =>
        a.id !== article.id &&
        a.language === article.language &&
        (a.categoryId === article.categoryId ||
          a.tags.some((t) => article.tags.some((x) => x.id === t.id))),
    )
    .slice(0, 3);
  return <CmsArticleView article={article} related={related} />;
}
