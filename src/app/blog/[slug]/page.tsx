import { notFound } from "next/navigation";
import { approvedArticles } from "@/content/publications";
import { ArticleTemplate } from "@/components/blog/article-template";
import { verifiedUpdatedAt } from "@/lib/articles";
import { configuredSiteUrl, pageMetadata } from "@/lib/metadata";

export function generateStaticParams() {
  return approvedArticles.map((article) => ({ slug: article.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = approvedArticles.find((item) => item.slug === slug);
  if (!article) return { robots: { index: false, follow: false } };
  const metadata = pageMetadata(
    article.title,
    article.excerpt,
    `/blog/${encodeURIComponent(article.slug)}`,
  );
  const updatedAt = verifiedUpdatedAt(article);
  return {
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      type: "article" as const,
      publishedTime: article.publishedAt,
      ...(updatedAt ? { modifiedTime: updatedAt } : {}),
      ...(article.author?.trim() ? { authors: [article.author] } : {}),
      images: [
        {
          url: new URL(article.image, configuredSiteUrl()).href,
          alt: article.imageAlt,
        },
      ],
    },
  };
}
export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = approvedArticles.find((item) => item.slug === slug);
  if (!article) notFound();
  const related = approvedArticles
    .filter(
      (item) => item.slug !== slug && item.categoryId === article.categoryId,
    )
    .slice(0, 3);
  return <ArticleTemplate article={article} related={related} />;
}
