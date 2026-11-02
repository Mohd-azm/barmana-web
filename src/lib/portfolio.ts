import type { PortfolioProject } from "@/content/site";

export function projectMatchesCategory(
  project: PortfolioProject,
  category: string,
) {
  return (
    category === "all" ||
    project.categoryId === category ||
    project.contribution === category ||
    project.status === category
  );
}
export function projectContributionLabel(project: PortfolioProject) {
  return project.contribution === "team"
    ? "سابقه اجرایی عضو تیم"
    : "پروژه بارمانا";
}
export function projectStatusLabel(project: PortfolioProject) {
  return project.status === "in-development" ? "در حال توسعه" : "تکمیل‌شده";
}
