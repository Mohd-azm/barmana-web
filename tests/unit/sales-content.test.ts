import test from "node:test";
import assert from "node:assert/strict";
import { portfolio } from "../../src/content/portfolio";
import {
  companyStatistics,
  companyProfile,
} from "../../src/content/company-profile";
import { summarizeProjects } from "../../src/lib/project-statistics";
import {
  safePublicHttpsUrl,
  projectWebsiteUrl,
} from "../../src/lib/project-website";
import { articles, type BlogPost } from "../../src/content/publications";
import {
  isArticlePublished,
  verifiedUpdatedAt,
  articleReadingMinutes,
  articleHeadings,
} from "../../src/lib/articles";

test("sales content: the shared totals derive from all approved records and exclude duplicates or unpublished records", () => {
  assert.deepEqual(summarizeProjects(portfolio), {
    profileTotal: 34,
    publishedTotal: 34,
    directProjects: 13,
    directCompleted: 6,
    teamEngagements: 21,
    completed: 27,
    active: 7,
    resumeEntries: 32,
    supplementaryEntries: 2,
  });
  assert.equal(companyStatistics.profileTotal, portfolio.length);
  assert.equal(
    summarizeProjects([
      ...portfolio,
      portfolio[0],
      { ...portfolio[0], id: "unpublished-test", publicationApproved: false },
    ]).profileTotal,
    34,
  );
  assert.equal(companyProfile.legalName, "بارمان علوم گستر");
});
test("sales content: new projects preserve exactly the company-confirmed facts and verified destinations", () => {
  for (const [id, url] of [
    ["kth", "https://kthpart.ir/"],
    ["lalezar", "https://lalezar-parse.ir/"],
  ]) {
    const project = portfolio.find((item) => item.id === id)!;
    assert.equal(project.status, "completed");
    assert.equal(project.contribution, "company");
    assert.equal(project.publicationApproved, true);
    assert.equal(projectWebsiteUrl(project), url);
    assert.equal(project.coverKind, "screenshot");
    assert.ok(project.sourceNote);
    assert.equal(project.technologies, undefined);
    assert.equal(project.results, undefined);
    assert.equal(project.sourcePages, undefined);
  }
  assert.equal(
    portfolio.filter((project) => projectWebsiteUrl(project)).length,
    2,
  );
});
test("sales content: website links reject unsafe schemes, credentials and private endpoints and require real completion and verification", () => {
  for (const value of [
    "javascript:alert(1)",
    "http://kthpart.ir/",
    "//kthpart.ir/",
    "https://user:secret@kthpart.ir/",
    "https://127.0.0.1/",
    "https://[::1]/",
    "https://2130706433/",
    "https://localhost/",
    "https://a.internal/",
    "https://kthpart.ir:444/",
    "https://kthpart.ir/\n",
  ]) {
    assert.equal(safePublicHttpsUrl(value), undefined, value);
  }
  const project = portfolio.find((item) => item.id === "kth")!;
  assert.equal(
    projectWebsiteUrl({ ...project, status: "in-development" }),
    undefined,
  );
  assert.equal(
    projectWebsiteUrl({
      ...project,
      websiteVerification: {
        checkedAt: "2026-11-02",
        available: false,
        source: "unavailable",
      },
    }),
    undefined,
  );
  assert.equal(
    projectWebsiteUrl({ ...project, publicationApproved: false }),
    undefined,
  );
});
const article: BlogPost = {
  slug: "unit-only",
  title: "محتوای آزمون؛ منتشر نمی‌شود",
  excerpt: "خلاصه آزمون",
  categoryId: "web",
  publishedAt: "2026-01-01",
  image: "/images/capability-booking.webp",
  imageAlt: "تصویر آزمون",
  blocks: [
    { type: "paragraph", text: Array(401).fill("واژه").join(" ") },
    { type: "heading", text: "بخش نخست", level: 3 },
    { type: "heading", text: "زیربخش", level: 3 },
    { type: "heading", text: "بخش دوم", level: 2 },
  ],
  publicationApproved: true,
};
test("articles: unpublished, draft, future and invalid records are excluded without inventing production articles", () => {
  const now = Date.parse("2026-11-02");
  assert.equal(articles.length, 0);
  assert.equal(isArticlePublished(article, now), true);
  for (const override of [
    { publicationApproved: false },
    { publicationStatus: "draft" as const },
    { publishedAt: "2030-01-01" },
    { publishedAt: "invalid" },
  ])
    assert.equal(isArticlePublished({ ...article, ...override }, now), false);
});
test("articles: reading time, update dates and heading anchors are deterministic and safe", () => {
  assert.equal(articleReadingMinutes(article), 3);
  assert.deepEqual(
    articleHeadings(article).map((heading) => heading.level),
    [2, 3, 2],
  );
  assert.equal(
    new Set(articleHeadings(article).map((heading) => heading.id)).size,
    3,
  );
  assert.equal(
    verifiedUpdatedAt(
      { ...article, updatedAt: "2026-02-01" },
      Date.parse("2026-11-02"),
    ),
    "2026-02-01",
  );
  for (const updatedAt of ["2025-01-01", "2030-01-01", "bad"])
    assert.equal(
      verifiedUpdatedAt({ ...article, updatedAt }, Date.parse("2026-11-02")),
      undefined,
    );
});
