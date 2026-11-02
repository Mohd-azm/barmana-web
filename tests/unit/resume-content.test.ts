import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { portfolio as allProjects, services } from "../../src/content/site";
const portfolio = allProjects;
import {
  portfolioDomains,
  featuredProjectIds,
} from "../../src/content/portfolio";
import {
  companyContact,
  companyProfile,
  companySocialLinks,
  companyStatistics,
} from "../../src/content/company-profile";
import { projectMatchesCategory } from "../../src/lib/portfolio";

test("all 32 profile entries are represented exactly once and preserve attribution and status", () => {
  const portfolio = allProjects.filter(
    (project) => project.sourcePages?.length,
  );
  assert.equal(portfolio.length, 32);
  assert.equal(new Set(portfolio.map((project) => project.id)).size, 32);
  assert.equal(
    portfolio.filter((project) => project.contribution === "company").length,
    11,
  );
  assert.equal(
    portfolio.filter((project) => project.contribution === "team").length,
    21,
  );
  assert.equal(
    portfolio.filter((project) => project.status === "in-development").length,
    7,
  );
  assert.equal(
    portfolio.filter((project) => project.status === "completed").length,
    25,
  );
  assert.equal(
    portfolio.filter(
      (project) =>
        project.contribution === "company" && project.status === "completed",
    ).length,
    4,
  );
  assert.deepEqual(
    Array.from(
      { length: 17 },
      (_, i) =>
        portfolio.filter((project) => project.sourcePages?.includes(i + 1))
          .length,
    ),
    [1, 2, 2, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  );
  for (const project of portfolio) {
    assert.ok(project.originalTitle);
    assert.ok(project.features?.length);
    assert.equal(project.coverKind, "illustration");
    assert.equal(
      project.publicUrl,
      undefined,
      "No public project URL is present in the supplied profile",
    );
    if (project.contribution === "team") {
      assert.ok(project.organization);
      assert.ok(project.period);
    }
    if (project.relatedProjectId)
      assert.ok(
        portfolio.some(
          (parent) =>
            parent.id === project.relatedProjectId &&
            parent.contribution === "company",
        ),
      );
    for (const service of project.serviceIds ?? [])
      assert.ok(services.some((item) => item.id === service));
  }
});
test("published statistics are consistent and never convert team history into company founding or contracts", () => {
  assert.equal(
    companyStatistics.profileTotal,
    companyStatistics.directProjects + companyStatistics.teamEngagements,
  );
  assert.equal(
    companyStatistics.profileTotal,
    companyStatistics.resumeEntries + companyStatistics.supplementaryEntries,
  );
  assert.equal(
    companyStatistics.profileTotal,
    companyStatistics.completed + companyStatistics.active,
  );
  assert.equal(
    companyStatistics.completed,
    companyStatistics.directCompleted + companyStatistics.teamEngagements,
  );
  assert.equal(companyProfile.foundedAt, null);
  assert.equal(companyProfile.legalName, "بارمان علوم گستر");
  assert.ok(
    featuredProjectIds.every(
      (id) =>
        portfolio.find((project) => project.id === id)?.contribution ===
        "company",
    ),
  );
});
test("all nine resume service groups and the approved sales service have source coverage", () => {
  assert.equal(services.length, 10);
  assert.equal(new Set(services.map((service) => service.id)).size, 10);
  assert.equal(
    services.filter((service) => service.sourcePages?.length).length,
    9,
  );
  assert.equal(services.filter((service) => service.featured).length, 6);
  assert.ok(
    services.every(
      (service) =>
        (service.sourcePages?.length ||
          (service.id === "digital-menu" && service.sourceNote)) &&
        service.features.length >= 3,
    ),
  );
  assert.ok(
    !services.some((service) =>
      ["ecommerce", "seo", "redesign"].includes(service.id),
    ),
  );
  assert.equal(
    portfolio.filter((project) => projectMatchesCategory(project, "company"))
      .length,
    13,
  );
  assert.equal(
    portfolio.filter((project) => projectMatchesCategory(project, "team"))
      .length,
    21,
  );
  assert.equal(
    portfolio.filter((project) => projectMatchesCategory(project, "not-real"))
      .length,
    0,
  );
  assert.ok(
    portfolioDomains.every((domain) =>
      portfolio.some((project) => projectMatchesCategory(project, domain.id)),
    ),
  );
});
test("the exact verified contact channels are centralized without an invented address or map", () => {
  assert.equal(companyContact.phone, "03142291150");
  assert.equal(companyContact.phoneHref, "tel:+983142291150");
  assert.equal(companyContact.mobile, "09966008843");
  assert.equal(companyContact.mobileHref, "tel:+989966008843");
  assert.equal(companyContact.email, "info@bog.co.ir");
  assert.equal(companyContact.website, "https://bog.co.ir/");
  assert.equal(companyContact.address, null);
  assert.equal(companyContact.mapUrl, null);
  assert.deepEqual(
    companySocialLinks.map((link) => link.href),
    ["https://t.me/barmana_co"],
  );
});
test("the logo source is byte-identical and all icon derivatives preserve its complete square image", async () => {
  const source = readFileSync("assets/sources/Barmana.jpeg");
  const hash = (bytes: Buffer) =>
    createHash("sha256").update(bytes).digest("hex");
  assert.equal(
    hash(source),
    hash(readFileSync("public/brand/barmana-official.jpeg")),
  );
  for (const [file, size] of [
    ["icon-32.png", 32],
    ["icon-192.png", 192],
    ["icon-512.png", 512],
    ["apple-touch-icon.png", 180],
  ] as const) {
    const actual = await sharp(`public/brand/${file}`)
      .raw()
      .toBuffer({ resolveWithObject: true });
    const expected = await sharp(source)
      .resize(size, size)
      .raw()
      .toBuffer({ resolveWithObject: true });
    assert.equal(actual.info.width, size);
    assert.equal(actual.info.height, size);
    assert.deepEqual(actual.data, expected.data);
  }
  const compatibility = readFileSync("public/brand/barmana-mark.svg", "utf8");
  assert.ok(compatibility.includes(source.toString("base64")));
  assert.ok(!compatibility.includes("<path"));
});
