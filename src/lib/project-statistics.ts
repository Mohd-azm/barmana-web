import type { PortfolioProject } from "@/content/site";

/** Derive live counts from unique, approved records, never from editorial metrics. */
export function summarizeProjects(projects: readonly PortfolioProject[]) {
  const unique = [
    ...new Map(
      projects.filter((p) => p.publicationApproved).map((p) => [p.id, p]),
    ).values(),
  ];
  const company = unique.filter((p) => p.contribution === "company");
  return {
    profileTotal: unique.length,
    publishedTotal: unique.length,
    directProjects: company.length,
    directCompleted: company.filter((p) => p.status === "completed").length,
    teamEngagements: unique.filter((p) => p.contribution === "team").length,
    completed: unique.filter((p) => p.status === "completed").length,
    active: unique.filter((p) => p.status === "in-development").length,
    resumeEntries: unique.filter((p) => p.sourcePages?.length).length,
    supplementaryEntries: unique.filter((p) => !p.sourcePages?.length).length,
  };
}
