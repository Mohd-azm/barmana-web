import { notFound } from "next/navigation";
import { CmsArticleView } from "@/components/blog/cms-article";
import { resolveArticle, cmsArticleMetadata } from "@/server/cms/public";
import { relatedNews } from "@/server/news/public";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { article } = resolveArticle((await params).slug);
  return article?.kind === "news"
    ? cmsArticleMetadata(article)
    : { robots: { index: false, follow: false } };
}
export default async function NewsDetail({ params }: Props) {
  const { article } = resolveArticle((await params).slug);
  if (!article || article.kind !== "news") notFound();
  const related = relatedNews(article);
  return <CmsArticleView article={article} related={related} />;
}
