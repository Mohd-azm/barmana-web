import { notFound } from "next/navigation";
import { SiteLink as Link } from "@/components/ui/site-link";
import { approvedProjects } from "@/content/publications";
import { Breadcrumb } from "@/components/layout/page-hero";
import { OptimizedImage } from "@/components/ui/optimized-image";
import { CallToAction } from "@/components/home/call-to-action";
import { pageMetadata } from "@/lib/metadata";
import { projectContributionLabel, projectStatusLabel } from "@/lib/portfolio";
import { services } from "@/content/site";
export function generateStaticParams() {
  return approvedProjects.map((p) => ({ slug: p.id }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = approvedProjects.find((p) => p.id === slug);
  return item
    ? pageMetadata(
        item.title,
        item.description,
        `/portfolio/${encodeURIComponent(item.id)}`,
      )
    : {};
}
export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = approvedProjects.find((p) => p.id === slug);
  if (!project) notFound();
  return (
    <main id="main-content" className="inner-page">
      <section className="detail-hero">
        <div className="container">
          <Breadcrumb
            current={project.title}
            parent={{ title: "نمونه‌کارها", href: "/portfolio" }}
          />
          <h1>{project.title}</h1>
          <p>{project.category}</p>
          <p>
            {projectContributionLabel(project)} · {projectStatusLabel(project)}
          </p>
        </div>
      </section>
      <article className="article-body container">
        <figure className="project-detail-cover">
          <OptimizedImage
            src={project.image}
            alt={project.imageAlt}
            width={1280}
            height={828}
            priority
          />
          <figcaption>
            بازآفرینی تصویری پروژه؛ این کاور تصویر اصلی رابط کاربری نیست.
          </figcaption>
        </figure>
        <div className="prose">
          {project.contribution === "team" && (
            <p className="source-disclosure">
              این مورد، سابقه پیشین عضو تیم است و قرارداد مستقیم بارمانا با
              مجموعه نام‌برده محسوب نمی‌شود.
            </p>
          )}
          {project.status === "in-development" && (
            <p className="source-disclosure">
              این پروژه در زمان تهیه رزومه در حال توسعه است. موارد زیر، دامنه
              توسعه‌اند و به معنی عرضه عمومی یا تحویل نهایی نیستند.
            </p>
          )}
          <h2>معرفی پروژه</h2>
          <p>{project.description}</p>
          <p>{project.details}</p>
          {project.originalTitle && !project.organization && (
            <p>
              نام در رزومه: <bdi>{project.originalTitle}</bdi>
            </p>
          )}
          {project.organization && (
            <p>
              مجموعه درج‌شده در رزومه: <bdi>{project.organization}</bdi>
            </p>
          )}
          {project.period && <p>بازه ثبت‌شده: {project.period}</p>}
          {project.location && <p>محل فعالیت ثبت‌شده: {project.location}</p>}
          {project.features?.length ? (
            <>
              <h2>
                {project.contribution === "team"
                  ? "مسئولیت‌های عضو تیم"
                  : project.status === "in-development"
                    ? "زمینه‌های در حال توسعه"
                    : "کار انجام‌شده"}
              </h2>
              <ul>
                {project.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </>
          ) : null}
          {project.results && (
            <>
              <h2>
                {project.contribution === "team"
                  ? "خروجی مسئولیت ثبت‌شده"
                  : "خروجی تحویل‌شده"}
              </h2>
              <p>{project.results}</p>
            </>
          )}
          {project.technologies?.length ? (
            <>
              <h2>فناوری‌های قابل انتشار</h2>
              <ul>
                {project.technologies.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </>
          ) : null}
          {project.relatedProjectId && (
            <p>
              <Link
                className="text-link"
                href={`/portfolio/${project.relatedProjectId}`}
              >
                معرفی سامانه مرتبط
              </Link>
            </p>
          )}
          {project.serviceIds?.length ? (
            <>
              <h2>خدمات مرتبط</h2>
              <ul>
                {project.serviceIds.map((id) => {
                  const service = services.find((item) => item.id === id);
                  return service ? (
                    <li key={id}>
                      <Link className="text-link" href={`/services/${id}`}>
                        {service.title}
                      </Link>
                    </li>
                  ) : null;
                })}
              </ul>
            </>
          ) : null}
          <p className="source-reference">
            منبع: رزومه رسمی گروه بارمانا، صفحه‌های{" "}
            {project.sourcePages
              ?.map((page) => new Intl.NumberFormat("fa-IR").format(page))
              .join("، ")}
            . اطلاعات مطابق وضعیت ثبت‌شده در رزومه ارائه شده‌اند.
          </p>
        </div>
        <div className="article-actions">
          {project.publicUrl && (
            <a
              className="button button--outline"
              href={project.publicUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              مشاهده وب‌سایت پروژه
            </a>
          )}
          <Link className="text-link" href="/portfolio">
            بازگشت به نمونه‌کارها
          </Link>
        </div>
      </article>
      <CallToAction />
    </main>
  );
}
