import { notFound, redirect } from "next/navigation";
import { currentSession } from "@/server/cms/auth";
import {
  authors,
  getArticle,
  articleSummaries,
  taxonomy,
} from "@/server/cms/articles";
import { database } from "@/server/cms/database";
import { AuthForm, LogoutButton } from "@/components/admin/auth-forms";
import {
  ArticleManager,
  TaxonomyManager,
  type ArticleSummary,
} from "@/components/admin/content-manager";
import { ArticleEditor } from "@/components/admin/article-editor";
import { MediaLibrary } from "@/components/admin/media-library";
import { CmsArticleView } from "@/components/blog/cms-article";
import { SiteLink } from "@/components/ui/site-link";
import { AutomationManager } from "@/components/admin/automation-manager";
import { LeadsManager } from "@/components/admin/leads-manager";
import { automationDashboard } from "@/server/content-automation/dashboard";
import { listLeads } from "@/server/content-automation/leads";
import { NewsManager } from "@/components/admin/news-manager";
import { newsDashboard } from "@/server/news/store";
export const runtime = "nodejs";
export default async function AdminPage({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const { path = [] } = await params,
    section = path[0] || "dashboard",
    session = await currentSession();
  if (section === "login") {
    if (session)
      redirect(session.user.mustChangePassword ? "/admin/password" : "/admin");
    return (
      <main id="main-content" className="cms-admin container">
        <AuthForm />
      </main>
    );
  }
  if (!session) redirect("/admin/login");
  if (session.user.mustChangePassword && section !== "password")
    redirect("/admin/password");
  if (section === "preview" && path.length === 2) {
    const a = getArticle(path[1]);
    if (!a || a.deletedAt) notFound();
    return <CmsArticleView article={a} preview />;
  }
  if (
    ![
      "dashboard",
      "articles",
      "media",
      "taxonomy",
      "password",
      "automation",
      "leads",
      "news",
      "newsdesk",
    ].includes(section) ||
    path.length > 2
  )
    notFound();
  const article =
    ["articles", "news"].includes(section) && path[1] && path[1] !== "new"
      ? getArticle(path[1])
      : null;
  if (
    ["articles", "news"].includes(section) &&
    path[1] &&
    path[1] !== "new" &&
    (!article ||
      article.deletedAt ||
      article.kind !== (section === "news" ? "news" : "article"))
  )
    notFound();
  const summaries: ArticleSummary[] =
    (["articles", "news"].includes(section) && !path[1]) ||
    section === "dashboard"
      ? articleSummaries(section === "news" ? "news" : "article")
      : [];
  const counts = database()
    .prepare(
      "SELECT status,COUNT(*) AS count FROM articles WHERE kind='article' AND deleted_at IS NULL GROUP BY status",
    )
    .all();
  const count = (status: string) =>
    Number(counts.find((c) => c.status === status)?.count || 0);
  return (
    <main id="main-content" className="cms-admin container">
      <div className="cms-admin-top">
        <div>
          <strong>مدیریت محتوای بارمانا</strong>
          <span>{session.user.displayName}</span>
        </div>
        <LogoutButton csrf={session.csrfToken} />
      </div>
      <nav className="cms-admin-nav" aria-label="بخش‌های مدیریت">
        {[
          { key: "dashboard", href: "/admin", label: "داشبورد" },
          { key: "articles", href: "/admin/articles", label: "مقالات" },
          { key: "news", href: "/admin/news", label: "اخبار" },
          { key: "newsdesk", href: "/admin/newsdesk", label: "پایش خبر" },
          { key: "media", href: "/admin/media", label: "رسانه" },
          {
            key: "automation",
            href: "/admin/automation",
            label: "انتشار خودکار",
          },
          {
            key: "leads",
            href: "/admin/leads",
            label: `درخواست‌ها (${Number(database().prepare("SELECT COUNT(*) AS n FROM article_leads WHERE status='new'").get()!.n)} جدید)`,
          },
          {
            key: "taxonomy",
            href: "/admin/taxonomy",
            label: "دسته‌بندی و برچسب",
          },
          { key: "password", href: "/admin/password", label: "تغییر رمز" },
        ].map((n) => (
          <SiteLink
            key={n.key}
            href={n.href}
            aria-current={section === n.key ? "page" : undefined}
          >
            {n.label}
          </SiteLink>
        ))}
      </nav>
      {section === "dashboard" && (
        <>
          <div className="cms-section-top">
            <div>
              <span className="eyebrow">مرکز انتشار</span>
              <h1>داشبورد محتوا</h1>
              <p>
                ایده‌ها را بنویسید، بازبینی کنید و با کنترل کامل منتشر کنید.
              </p>
            </div>
            <SiteLink
              className="button button--primary"
              href="/admin/articles/new"
            >
              ساخت مقاله
            </SiteLink>
          </div>
          <section className="cms-stats" aria-label="آمار مقالات">
            {[
              ["کل مقالات", counts.reduce((n, r) => n + Number(r.count), 0)],
              ["منتشرشده", count("published")],
              ["پیش‌نویس", count("draft")],
              ["غیرفعال", count("disabled")],
              ["بایگانی", count("archived")],
            ].map(([title, n]) => (
              <div key={String(title)} className="cms-panel">
                <span>{title}</span>
                <strong>
                  {new Intl.NumberFormat("fa-IR").format(Number(n))}
                </strong>
              </div>
            ))}
          </section>
          <section className="cms-panel">
            <h2>آخرین ویرایش‌ها</h2>
            {summaries
              .filter((a) => !a.deletedAt)
              .slice(0, 6)
              .map((a) => (
                <div className="cms-article-row" key={a.id}>
                  <SiteLink href={`/admin/articles/${a.id}`}>
                    {a.title}
                  </SiteLink>
                  <span>{articleStatusLabels[a.status]}</span>
                </div>
              ))}
            {!summaries.length && (
              <p className="cms-empty">
                نخستین مقاله خود را بسازید. هیچ مقاله آزمایشی در سایت منتشر نشده
                است.
              </p>
            )}
          </section>
        </>
      )}
      {section === "password" && (
        <AuthForm passwordChange csrf={session.csrfToken} />
      )}
      {["articles", "news"].includes(section) &&
        (path[1] ? (
          <ArticleEditor
            initial={article}
            user={session.user}
            csrf={session.csrfToken}
            categories={taxonomy()}
            authors={authors()}
            contentKind={section === "news" ? "news" : "article"}
          />
        ) : (
          <ArticleManager
            articles={summaries}
            csrf={session.csrfToken}
            contentKind={section === "news" ? "news" : "article"}
          />
        ))}
      {section === "media" && (
        <section className="cms-panel">
          <h1>رسانه‌های وب‌سایت</h1>
          <MediaLibrary csrf={session.csrfToken} />
        </section>
      )}
      {section === "taxonomy" && (
        <TaxonomyManager initial={taxonomy()} csrf={session.csrfToken} />
      )}
      {section === "automation" && (
        <AutomationManager
          initial={automationDashboard()}
          authors={authors()}
          csrf={session.csrfToken}
        />
      )}
      {section === "leads" && (
        <LeadsManager
          initial={listLeads(new URLSearchParams())}
          authors={authors()}
          csrf={session.csrfToken}
        />
      )}
      {section === "newsdesk" && (
        <NewsManager initial={newsDashboard()} csrf={session.csrfToken} />
      )}
    </main>
  );
}
import { articleStatusLabels } from "@/lib/cms/types";
