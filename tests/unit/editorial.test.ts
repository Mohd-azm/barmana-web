import { test } from "node:test";
import assert from "node:assert/strict";
import {
  editorialNoon,
  publicationWindow,
  nextEditorialDay,
  mayPublishAt,
  reviewEditorialStructure,
  planEditorialDates,
} from "../../src/lib/content-automation/editorial";
import type { ContentNode } from "../../src/lib/cms/types";

test("editorial: local noon follows Tehran and London IANA time, including UK DST", () => {
  assert.equal(
    new Date(editorialNoon("fa", "2026-11-18")).toISOString(),
    "2026-11-18T08:30:00.000Z",
  );
  for (const [day, clock] of [
    ["2027-03-14", "12:00"],
    ["2027-03-28", "11:00"],
    ["2027-10-31", "12:00"],
    ["2027-11-07", "12:00"],
  ])
    assert.equal(
      new Date(editorialNoon("en", day)).toISOString(),
      `${day}T${clock}:00.000Z`,
    );
});

test("editorial: preflight is bounded; early, late and different-day publication are rejected", () => {
  for (const language of ["fa", "en"] as const) {
    const at = editorialNoon(language, "2026-11-18");
    assert.equal(publicationWindow(language, at - 10 * 60000).eligible, true);
    assert.equal(publicationWindow(language, at - 16 * 60000).eligible, false);
    assert.equal(publicationWindow(language, at - 1000).eligible, false);
    assert.equal(mayPublishAt(language, "2026-11-18", at - 1), false);
    assert.equal(mayPublishAt(language, "2026-11-18", at), true);
    assert.equal(mayPublishAt(language, "2026-11-18", at + 30000), true);
    assert.equal(mayPublishAt(language, "2026-11-18", at + 30001), false);
    assert.equal(mayPublishAt(language, "2026-11-18", at + 86400000), false);
    assert.equal(nextEditorialDay(language, at), "2026-11-19");
  }
});

test("editorial: actual Los Angeles trigger pairs cover every day, including US/UK DST mismatches, without two eligible slots", () => {
  const la = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Los_Angeles",
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
  });
  for (let n = 0; n < 365; n++) {
    const day = new Date(Date.UTC(2027, 0, 1 + n)).toISOString().slice(0, 10);
    for (const language of ["fa", "en"] as const) {
      const target = editorialNoon(language, day),
        preflight = target - 10 * 60000,
        clock = la.format(preflight),
        candidates =
          language === "fa" ? ["00:20", "01:20"] : ["03:50", "04:50"];
      assert.ok(candidates.includes(clock), `${language} ${day} ${clock}`);
      const eligible = [-3600000, 0, 3600000].filter((offset) => {
        const at = preflight + offset;
        return (
          candidates.includes(la.format(at)) &&
          publicationWindow(language, at).eligible
        );
      });
      assert.equal(
        eligible.length,
        1,
        `${language} ${day} should only run once`,
      );
    }
    const midnightTehran = editorialNoon("fa", day) - 12 * 3600000 + 5 * 60000;
    assert.ok(
      ["12:35", "13:35"].includes(la.format(midnightTehran)),
      `preparation ${day}`,
    );
  }
});

function article(sections = 5): ContentNode {
  const blocks: ContentNode[] = [{ type: "image", attrs: { asset: "banner" } }];
  for (let i = 1; i <= sections; i++)
    blocks.push(
      {
        type: "heading",
        attrs: { level: 2 },
        content: [{ type: "text", text: `بخش ${i}` }],
      },
      { type: "image", attrs: { asset: `section-${i}` } },
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text:
              `${i} ` +
              Array.from({ length: 75 }, (_, n) => `مفهوم${n}`).join(" "),
          },
        ],
      },
    );
  return { type: "doc", content: blocks };
}
const roles = [
  "cover",
  "banner",
  ...Array.from({ length: 5 }, (_, n) => `section-${n + 1}`),
];
test("editorial: five H2 sections require exactly seven distinct assigned images", () => {
  assert.deepEqual(reviewEditorialStructure(article(), roles), {
    words: 390,
    sections: 5,
    images: 7,
  });
  assert.throws(() => reviewEditorialStructure(article(), roles.slice(1)));
  assert.throws(() => reviewEditorialStructure(article(), [...roles, "cover"]));
  const doc = article();
  doc.content![2].attrs!.asset = "section-2";
  assert.throws(() => reviewEditorialStructure(doc, roles));
});
test("editorial: multiple H1s, missing section images and repeated paragraphs fail the quality gate", () => {
  const doc = article();
  doc.content![1].attrs!.level = 1;
  assert.throws(() => reviewEditorialStructure(doc, roles));
  const missing = article();
  missing.content!.splice(2, 1);
  assert.throws(() => reviewEditorialStructure(missing, roles));
  const repeated = article();
  repeated.content!.push(repeated.content![3]);
  assert.throws(() => reviewEditorialStructure(repeated, roles));
});

test("editorial: missed slots retain owner order, occupy one day each and never overtake an earlier failed topic", () => {
  const slots = [
    { order: 1, day: "2026-11-17", status: "pending" },
    { order: 2, day: "2026-11-18", status: "ready" },
    { order: 3, day: "2026-11-19", status: "pending" },
  ];
  const noon = editorialNoon("fa", "2026-11-18");
  assert.deepEqual(planEditorialDates(slots, "fa", noon - 3600000), [
    { order: 1, day: "2026-11-18" },
    { order: 2, day: "2026-11-19" },
    { order: 3, day: "2026-11-20" },
  ]);
  assert.deepEqual(planEditorialDates(slots, "fa", noon + 60000), [
    { order: 1, day: "2026-11-19" },
    { order: 2, day: "2026-11-20" },
    { order: 3, day: "2026-11-21" },
  ]);
  assert.equal(
    planEditorialDates(slots, "fa", noon - 3600000, ["2026-11-18"])[0].day,
    "2026-11-19",
  );
  assert.equal(
    planEditorialDates(
      [{ order: 1, day: "2026-11-19", status: "pending" }],
      "fa",
      noon - 3600000,
    )[0].day,
    "2026-11-19",
  );
});
