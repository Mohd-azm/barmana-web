import type { PortfolioProject } from "@/content/site";

export function safePublicHttpsUrl(
  value: string | undefined,
): string | undefined {
  if (!value || /[\s\u0000-\u001f]/.test(value)) return;
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      (url.port && url.port !== "443") ||
      !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/i.test(
        url.hostname,
      ) ||
      /\.(?:localhost|local|internal|test|invalid|example)$/i.test(
        url.hostname,
      ) ||
      /(^|\.)example\.(?:com|net|org)$/i.test(url.hostname)
    )
      return;
    return url.href;
  } catch {
    return;
  }
}

export function projectWebsiteUrl(
  project: PortfolioProject,
): string | undefined {
  return project.publicationApproved &&
    project.status === "completed" &&
    project.websiteVerification?.available
    ? safePublicHttpsUrl(project.publicUrl)
    : undefined;
}
