import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  pricingTariffs,
  projectTypes,
  pricingFeatures,
  type TariffConfiguration,
} from "../../src/content/pricing";
import {
  estimateProject,
  parsePricingSelection,
  resolveFeatures,
  removeFeature,
  startingPriceFor,
  type PricingSelection,
} from "../../src/lib/pricing";
import { createContactHandler } from "../../src/server/contact/handler";
import {
  renderContactEmail,
  type ContactEmail,
} from "../../src/server/contact/email-template";

const now = new Date("2026-11-02T12:00:00Z");
const selection: PricingSelection = {
  projectType: "corporate",
  method: "custom",
  features: [],
  complexity: "simple",
};
// Synthetic amounts are confined to tests; they are not company tariffs or imported by app routes.
function fixture(): TariffConfiguration {
  return {
    ...structuredClone(pricingTariffs),
    validFrom: "2026-01-01",
    base: { corporate: { minimum: 1000, maximum: 2000 } },
    methods: { custom: { minimum: 0, maximum: 0 } },
    features: Object.fromEntries(
      pricingFeatures.map((feature) => [
        feature.id,
        { minimum: 100, maximum: 200 },
      ]),
    ),
    complexityMultipliers: {
      simple: 1,
      medium: 1.5,
      advanced: 2,
      enterprise: 3,
    },
  };
}
test("pricing: public starting prices share the engine's validity rules", () => {
  assert.equal(
    startingPriceFor("digital-menu", pricingTariffs, now),
    5_000_000,
  );
  assert.equal(startingPriceFor("corporate", pricingTariffs, now), null);
  assert.equal(
    startingPriceFor(
      "digital-menu",
      { ...pricingTariffs, validUntil: "2026-11-01" },
      now,
    ),
    null,
  );
  assert.equal(
    startingPriceFor(
      "digital-menu",
      { ...pricingTariffs, validFrom: "2026-11-03" },
      now,
    ),
    null,
  );
});

test("pricing: absent company tariffs never become invented prices; the menu amount is starting-only", () => {
  for (const project of projectTypes) {
    const result = estimateProject(
      { ...selection, projectType: project.id },
      pricingTariffs,
      now,
    );
    assert.equal(result.status, "quote-required");
    assert.equal(result.range, null);
    assert.equal(
      result.startingFrom,
      project.id === "digital-menu" ? 5_000_000 : null,
    );
  }
});
test("pricing: approved ranges and complexity factors calculate the exact minimum and maximum", () => {
  const result = estimateProject(
    { ...selection, features: ["ux"], complexity: "medium" },
    fixture(),
    now,
  );
  assert.deepEqual(result.range, { minimum: 1650, maximum: 3300 });
  assert.equal(result.status, "estimated");
});
test("pricing: duplicates and included features are not billed twice", () => {
  const tariffs = fixture();
  tariffs.includedFeatures.corporate = ["ux"];
  const result = estimateProject(
    { ...selection, features: ["ux", "ux", "admin", "admin"] },
    tariffs,
    now,
  );
  assert.equal(result.lines.length, 2);
  assert.equal(result.lines.find((line) => line.id === "ux")?.included, true);
  assert.deepEqual(result.range, { minimum: 1100, maximum: 2200 });
});
test("pricing: prerequisites are normalized and removing them removes dependent choices", () => {
  assert.deepEqual(
    resolveFeatures("corporate", ["chatbot", "roles", "accounts", "roles"]),
    ["accounts", "ai", "chatbot", "roles"],
  );
  assert.deepEqual(
    removeFeature("corporate", ["accounts", "roles", "dashboard"], "accounts"),
    ["dashboard"],
  );
  assert.deepEqual(
    removeFeature("corporate", ["ai", "chatbot", "ai-analysis"], "ai"),
    [],
  );
  for (const project of projectTypes)
    for (const feature of pricingFeatures.filter((item) =>
      project.features.includes(item.id),
    ))
      for (const dependency of feature.requires ?? [])
        assert.ok(
          project.features.includes(dependency),
          `${project.id}: ${feature.id}`,
        );
});
test("pricing: incompatible methods, unrelated features and client-injected prices are rejected", () => {
  assert.equal(
    parsePricingSelection({
      ...selection,
      projectType: "mobile-app",
      method: "wordpress",
    }),
    undefined,
  );
  assert.equal(
    parsePricingSelection({
      ...selection,
      projectType: "personal",
      features: ["payments"],
    }),
    undefined,
  );
  assert.equal(
    parsePricingSelection({ ...selection, minimum: 100 }),
    undefined,
  );
  assert.equal(
    parsePricingSelection({ ...selection, features: [{}] }),
    undefined,
  );
  assert.equal(
    parsePricingSelection({ ...selection, features: Array(1000).fill("ux") }),
    undefined,
  );
  assert.equal(
    parsePricingSelection({ ...selection, complexity: "unknown" }),
    undefined,
  );
});
test("pricing: expired, future, invalid and overflowing configuration fails closed", () => {
  for (const tariffs of [
    Object.assign(fixture(), { validUntil: "2026-10-31" }),
    Object.assign(fixture(), { validFrom: "2030-01-01" }),
    Object.assign(fixture(), { validFrom: "invalid" }),
  ])
    assert.equal(estimateProject(selection, tariffs, now).range, null);
  const invalid = fixture();
  invalid.base.corporate = { minimum: -1, maximum: 100 };
  assert.equal(estimateProject(selection, invalid, now).range, null);
  const overflow = fixture();
  overflow.base.corporate = {
    minimum: Number.MAX_SAFE_INTEGER,
    maximum: Number.MAX_SAFE_INTEGER,
  };
  assert.equal(
    estimateProject({ ...selection, features: ["ux"] }, overflow, now).range,
    null,
  );
  const invalidFactor = fixture();
  invalidFactor.complexityMultipliers.simple = Infinity;
  assert.equal(estimateProject(selection, invalidFactor, now).range, null);
});
test("pricing: enterprise and advisory selections always require a scoped proposal", () => {
  assert.equal(
    estimateProject({ ...selection, complexity: "enterprise" }, fixture(), now)
      .range,
    null,
  );
  assert.equal(
    estimateProject({ ...selection, method: "advisory" }, fixture(), now).range,
    null,
  );
});
test("pricing: expired tariffs cannot leak stale line, method or recurring prices", () => {
  const tariffs = fixture();
  tariffs.validUntil = "2026-10-31";
  tariffs.includedFeatures.corporate = ["ux"];
  tariffs.recurring = [
    {
      id: "hosting",
      title: "داده آزمون",
      range: { minimum: 10, maximum: 20 },
      period: "yearly",
    },
  ];
  const result = estimateProject(
    { ...selection, features: ["ux", "admin"] },
    tariffs,
    now,
  );
  assert.equal(result.range, null);
  assert.equal(result.base, null);
  assert.equal(result.methodRange, null);
  assert.equal(result.complexityMultiplier, null);
  assert.ok(
    result.lines.every((line) => line.range === null && !line.included),
  );
  assert.equal(result.recurring[0].range, null);
  tariffs.validFrom = "2026-02-30";
  tariffs.validUntil = null;
  assert.equal(estimateProject(selection, tariffs, now).range, null);
});
function request(data: object) {
  return new Request("https://bog.co.ir/api/contact", {
    method: "POST",
    headers: {
      Origin: "https://bog.co.ir",
      "Content-Type": "application/json",
      "X-Forwarded-For": "192.0.2.44",
    },
    body: JSON.stringify(data),
  });
}
const body = () => ({
  name: "آزمون محاسبه‌گر",
  phone: "09123456789",
  email: "test@example.com",
  service: "website",
  message: "اطلاعات صرفاً برای آزمون خودکار است.",
  kind: "project",
  sourcePath: "/pricing-calculator",
  website: "",
  requestId: randomUUID(),
});
test("pricing contact: summary requires explicit consent, rejects price tampering, and uses the existing endpoint", async () => {
  const sent: ContactEmail[] = [];
  const post = createContactHandler({
    origin: () => "https://bog.co.ir",
    configured: () => true,
    send: async (mail) => {
      sent.push(mail);
    },
    now: () => now.getTime(),
  });
  assert.equal(
    (await post(request({ ...body(), estimate: selection }))).status,
    422,
  );
  assert.equal(
    (
      await post(
        request({ ...body(), estimate: selection, estimateConsent: false }),
      )
    ).status,
    422,
  );
  assert.equal(
    (
      await post(
        request({
          ...body(),
          estimate: { ...selection, range: { minimum: 1, maximum: 1 } },
          estimateConsent: true,
        }),
      )
    ).status,
    422,
  );
  assert.equal(sent.length, 0);
  const payload = { ...body(), estimate: selection, estimateConsent: true };
  assert.equal((await post(request(payload))).status, 202);
  assert.equal((await post(request(payload))).status, 202);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].estimate?.range, null);
  assert.deepEqual(sent[0].estimate?.selection, selection);
  const mail = renderContactEmail(sent[0]);
  assert.match(mail.html, /برآورد · نوع پروژه/);
  assert.match(mail.text, /نیازمند بررسی و استعلام/);
  assert.equal(
    (
      await post(
        request({ ...payload, estimate: { ...selection, features: ["ux"] } }),
      )
    ).status,
    409,
  );
});
