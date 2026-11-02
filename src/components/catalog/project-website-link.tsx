import { ExternalLink } from "lucide-react";
import type { PortfolioProject } from "@/content/site";
import { projectWebsiteUrl } from "@/lib/project-website";

export function ProjectWebsiteLink({
  project,
  className = "text-link project-website-link",
}: {
  project: PortfolioProject;
  className?: string;
}) {
  const href = projectWebsiteUrl(project);
  return href ? (
    <a
      href={href}
      className={className}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`مشاهده وب‌سایت ${project.originalTitle ?? project.title} در تب جدید`}
    >
      مشاهده وب‌سایت <ExternalLink size={16} aria-hidden="true" />
    </a>
  ) : null;
}
