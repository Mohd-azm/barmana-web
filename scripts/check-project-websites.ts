import { mkdir, writeFile } from "node:fs/promises";
import { portfolio } from "../src/content/portfolio";
import { safePublicHttpsUrl } from "../src/lib/project-website";

async function check(id: string, original: string) {
  const expectedHost = new URL(original).hostname.replace(/^www\./, "");
  let url = original;
  try {
    for (let redirects = 0; redirects < 5; redirects++) {
      if (
        !safePublicHttpsUrl(url) ||
        new URL(url).hostname.replace(/^www\./, "") !== expectedHost
      )
        return {
          id,
          url: original,
          available: false,
          reason: "Unapproved redirect destination",
        };
      let response = await fetch(url, {
        method: "HEAD",
        redirect: "manual",
        signal: AbortSignal.timeout(12_000),
      });
      if ([405, 501].includes(response.status))
        response = await fetch(url, {
          method: "GET",
          redirect: "manual",
          signal: AbortSignal.timeout(12_000),
        });
      await response.body?.cancel();
      if (
        [301, 302, 303, 307, 308].includes(response.status) &&
        response.headers.get("location")
      ) {
        url = new URL(response.headers.get("location")!, url).href;
        continue;
      }
      return {
        id,
        url: original,
        finalUrl: url,
        status: response.status,
        available: response.status >= 200 && response.status < 300,
        tlsVerification: true,
      };
    }
    return {
      id,
      url: original,
      available: false,
      reason: "Too many redirects",
    };
  } catch {
    return {
      id,
      url: original,
      available: false,
      reason: "Network or TLS verification failed",
    };
  }
}
async function main() {
  const projects = portfolio.filter(
    (project) =>
      project.publicationApproved &&
      project.status === "completed" &&
      safePublicHttpsUrl(project.publicUrl),
  );
  const results = [];
  // Small, bounded read-only check; it does not follow cross-domain redirects or change content.
  for (const project of projects)
    results.push(await check(project.id, project.publicUrl!));
  await mkdir("docs/reports", { recursive: true });
  await writeFile(
    "docs/reports/sales-project-links.json",
    JSON.stringify({ checkedAt: new Date().toISOString(), results }, null, 2) +
      "\n",
  );
  console.log(
    JSON.stringify({
      checked: results.length,
      available: results.filter((result) => result.available).length,
      results,
    }),
  );
  if (results.some((result) => !result.available)) process.exitCode = 1;
}
void main().catch(() => {
  console.error("Project website verification could not be completed.");
  process.exitCode = 1;
});
