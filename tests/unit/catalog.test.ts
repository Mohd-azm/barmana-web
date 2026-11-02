import test from "node:test";
import assert from "node:assert/strict";
import {
  matchesSearch,
  normalizePersian,
  paginate,
  parsePage,
} from "../../src/lib/catalog";
import { readCatalogState } from "../../src/lib/catalog-state";
import { validateContact } from "../../src/lib/contact";
import {
  approvedProjects,
  approvedArticles,
  teamMembers,
  companyMilestones,
} from "../../src/content/publications";
import { configuredSiteUrl, pageMetadata } from "../../src/lib/metadata";

test("Persian search normalizes Arabic letters, diacritics, digits and joiners", () => {
  assert.equal(normalizePersian("  بِكسب‌وكار يک ۱۲۳  "), "بکسب وکار یک 123");
  assert.equal(
    matchesSearch("كاربري نرم افزار", "تجربه کاربری", "نرم‌افزار سازمانی"),
    true,
  );
  assert.equal(matchesSearch("ناموجود", "توسعه وب"), false);
});
test("pagination calculates from real counts, clamps pages and handles zero records", () => {
  const records = Array.from({ length: 19 }, (_, i) => i + 1);
  assert.deepEqual(paginate(records, 2, 8), {
    items: [9, 10, 11, 12, 13, 14, 15, 16],
    page: 2,
    pages: 3,
    total: 19,
  });
  assert.deepEqual(paginate(records, 100, 8).items, [17, 18, 19]);
  assert.deepEqual(paginate([], 8, 8), {
    items: [],
    page: 1,
    pages: 0,
    total: 0,
  });
  assert.equal(paginate(records, NaN, 8).page, 1);
  assert.equal(parsePage("۲"), 2);
  for (const page of ["-1", "0", "1e9", "Infinity", "99999999", "<script>"])
    assert.equal(parsePage(page), 1);
});
test("URL query validation rejects unknown filters, unavailable sort and excessive input", () => {
  const state = readCatalogState(
    new URLSearchParams({
      category: "invalid",
      sort: "popular",
      q: "ی".repeat(300),
      page: "-2",
    }),
    ["all", "web"],
    false,
  );
  assert.deepEqual(state, {
    category: "all",
    sort: "newest",
    query: "ی".repeat(200),
    page: 1,
  });
  assert.equal(
    readCatalogState(new URLSearchParams("sort=popular"), ["all"], true).sort,
    "popular",
  );
});
test("contact validation accepts Persian/Arabic digits and rejects invalid or oversized input", () => {
  const values = {
    name: "کاربر آزمایشی",
    phone: "۰۹۱۲۳۴۵۶۷۸۹",
    email: "test@example.com",
    service: "website",
    message: "شرح درخواست آزمایشی برای اعتبارسنجی فرم",
  };
  assert.deepEqual(validateContact(values, true), {});
  assert.deepEqual(validateContact({ ...values, phone: "٠٩١٢٣٤٥٦٧٨٩" }), {});
  assert.deepEqual(
    validateContact({ ...values, phone: "+98 912 345 6789", email: "" }),
    {},
  );
  assert.ok(
    validateContact(
      { ...values, name: " ", phone: "12", email: "bad", message: "a" },
      true,
    ).name,
  );
  assert.ok(validateContact({ ...values, message: "a".repeat(2001) }).message);
  assert.ok(
    validateContact({ ...values, service: "not-a-topic" }, true).service,
  );
});
test("only source-approved project records are published; no articles, people or history are invented", () => {
  assert.equal(approvedProjects.length, 34);
  assert.equal(
    approvedProjects.filter((project) => project.sourcePages?.length).length,
    32,
  );
  assert.deepEqual(
    approvedProjects
      .filter((project) => !project.sourcePages?.length)
      .map((project) => project.id)
      .sort(),
    ["kth", "lalezar"],
  );
  assert.ok(
    approvedProjects.every(
      (project) =>
        project.publicationApproved &&
        (project.sourcePages?.length || project.sourceNote),
    ),
  );
  assert.equal(approvedArticles.length, 0);
  assert.equal(teamMembers.length, 0);
  assert.equal(companyMilestones.length, 0);
});
test("canonical URLs require a configured HTTPS origin", () => {
  const previous = process.env.SITE_URL;
  try {
    delete process.env.SITE_URL;
    assert.equal(
      pageMetadata("خدمات", "شرح خدمات", "/services").alternates?.canonical,
      "/services",
    );
    assert.equal(configuredSiteUrl()?.origin, "https://bog.co.ir");
    process.env.SITE_URL = "https://barmana.example";
    assert.equal(configuredSiteUrl()?.href, "https://barmana.example/");
    assert.equal(
      pageMetadata("خدمات", "شرح خدمات", "/services").alternates?.canonical,
      "/services",
    );
    for (const url of [
      "javascript:alert(1)",
      "http://barmana.example",
      "https://name:secret@example.com",
      "https://example.com/wrong",
      "https://example.com/?key=1",
    ]) {
      process.env.SITE_URL = url;
      assert.throws(configuredSiteUrl);
    }
  } finally {
    if (previous === undefined) delete process.env.SITE_URL;
    else process.env.SITE_URL = previous;
  }
});
