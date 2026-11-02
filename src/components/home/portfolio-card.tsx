import { OptimizedImage as Image } from "@/components/ui/optimized-image";
import { ArrowLeft } from "lucide-react";
import type { PortfolioProject } from "@/content/site";
import { SiteLink as Link } from "@/components/ui/site-link";
import { projectContributionLabel, projectStatusLabel } from "@/lib/portfolio";
import { ProjectWebsiteLink } from "@/components/catalog/project-website-link";

export function PortfolioCard({
  project,
  variant = "overlay",
}: {
  project: PortfolioProject;
  variant?: "overlay" | "listing";
}) {
  if (!project.publicationApproved) return null;
  if (variant === "listing")
    return (
      <article className="project-listing-card">
        <Link
          href={`/portfolio/${encodeURIComponent(project.id)}`}
          className="project-listing-card__link"
        >
          <div className="project-listing-card__image">
            <Image
              src={project.image}
              alt={project.imageAlt}
              width={820}
              height={530}
              sizes="(max-width: 767px) 100vw, (max-width: 1279px) 45vw, 300px"
            />
            <span>{project.category}</span>
            {project.coverKind === "illustration" && (
              <small className="project-cover-label">کاور مفهومی</small>
            )}
          </div>
          <div className="project-listing-card__body">
            <h2>{project.title}</h2>
            {project.contribution && (
              <div className="project-provenance">
                <span>{projectContributionLabel(project)}</span>
                <span>{projectStatusLabel(project)}</span>
              </div>
            )}
            <p>{project.description}</p>
            <span className="text-link">
              مشاهده پروژه
              <ArrowLeft size={16} aria-hidden="true" />
            </span>
          </div>
        </Link>
        <ProjectWebsiteLink project={project} />
      </article>
    );
  return (
    <div className="portfolio-preview">
      <Link
        href={`/portfolio/${encodeURIComponent(project.id)}`}
        className="portfolio-card"
      >
        <Image
          src={project.image}
          alt={project.imageAlt}
          fill
          width={820}
          height={530}
          sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw"
        />
        {project.coverKind === "illustration" && (
          <small className="project-cover-label">کاور مفهومی</small>
        )}
        <span className="portfolio-card__content">
          <span className="portfolio-card__tag">
            {project.status ? projectStatusLabel(project) : project.category}
          </span>
          <strong>{project.title}</strong>
          <span>{project.description}</span>
        </span>
        <span className="portfolio-card__arrow">
          <ArrowLeft size={20} aria-hidden="true" />
        </span>
      </Link>
      <ProjectWebsiteLink project={project} />
    </div>
  );
}
