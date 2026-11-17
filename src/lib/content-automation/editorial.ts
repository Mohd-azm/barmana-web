import type { ArticleLanguage } from "@/lib/cms/types";
import { addDays, localDate, zonedTime, validDate } from "./time";
import { zones } from "./types";
import type { ContentNode } from "@/lib/cms/types";
import { documentText } from "@/lib/cms/document";

/** Mandatory structural checks; factual and visual review remain editorial work. */
export function reviewEditorialStructure(
  document: ContentNode,
  roles: string[],
) {
  const sections: string[] = [],
    used: string[] = [],
    paragraphs = new Set<string>();
  let currentSection = "",
    sectionHasImage = false,
    lastLevel = 2;
  for (const node of document.content || []) {
    if (node.type === "heading") {
      const level = Number(node.attrs?.level);
      if (level < 2 || level > 4 || level > lastLevel + 1)
        throw Error(
          "Headings must follow one page H1 with a valid H2–H4 hierarchy.",
        );
      lastLevel = level;
      if (level === 2) {
        if (currentSection && !sectionHasImage)
          throw Error("An H2 section is missing its own image.");
        currentSection = `section-${sections.length + 1}`;
        sections.push(currentSection);
        sectionHasImage = false;
      }
    }
    if (node.type === "image") {
      const role = String(node.attrs?.asset || "");
      if (used.includes(role))
        throw Error("An image role is repeated in the article.");
      if (currentSection ? role !== currentSection : role !== "banner")
        throw Error(
          "Each image must belong to its own section or the opening banner.",
        );
      used.push(role);
      if (currentSection) sectionHasImage = true;
    }
    if (node.type === "paragraph") {
      const text = documentText(node).trim().replace(/\s+/g, " ");
      if (text.length > 80 && paragraphs.has(text))
        throw Error("A paragraph is repeated.");
      if (text) paragraphs.add(text);
    }
  }
  if (!sections.length || !sectionHasImage)
    throw Error("Every main section needs an image.");
  const expected = ["cover", "banner", ...sections];
  if (
    roles.length !== expected.length ||
    new Set(roles).size !== roles.length ||
    expected.some((role) => !roles.includes(role)) ||
    !used.includes("banner")
  )
    throw Error("A unique cover, banner and image for every H2 are required.");
  const text = documentText(document),
    words = text.split(/\s+/).filter(Boolean).length;
  // The owner's 1,500/1,300-word targets are guidance, never padding requirements.
  if (words < 300 || /\b(lorem ipsum|TODO|PLACEHOLDER)\b/i.test(text))
    throw Error("The article is incomplete or contains placeholder content.");
  return { words, sections: sections.length, images: expected.length };
}

export function editorialNoon(language: ArticleLanguage, day: string) {
  return zonedTime(day, "12:00", zones[language]);
}
export function publicationWindow(language: ArticleLanguage, now = Date.now()) {
  const day = localDate(now, zones[language]);
  const at = editorialNoon(language, day),
    remaining = at - now;
  return {
    day,
    at,
    remaining,
    eligible: remaining >= 60000 && remaining <= 15 * 60000,
  };
}
export function nextEditorialDay(language: ArticleLanguage, now = Date.now()) {
  return addDays(localDate(now, zones[language]));
}

export function planEditorialDates(
  entries: {
    order: number;
    day: string;
    status: string;
    ownerTest?: boolean;
  }[],
  language: ArticleLanguage,
  now = Date.now(),
  occupiedDays: string[] = [],
) {
  const pending = entries
      .filter((e) => e.status !== "published")
      .sort((a, b) => a.order - b.order),
    today = localDate(now, zones[language]),
    first = pending.find((e) => !e.ownerTest),
    occupied = new Set(occupiedDays);
  // A missed day advances to the next future noon, preserving topic order.
  // An entirely new campaign starts tomorrow, never on installation.
  let day =
    first &&
    validDate(first.day) &&
    first.day <= today &&
    now <= editorialNoon(language, today) + 30000
      ? today
      : nextEditorialDay(language, now);
  const result: { order: number; day: string }[] = [];
  for (const e of pending) {
    if (e.ownerTest) {
      result.push({ order: e.order, day: e.day });
      occupied.add(e.day);
      continue;
    }
    // Preserve a deliberate future deferral while moving later topics forward.
    if (validDate(e.day) && e.day > day) day = e.day;
    while (occupied.has(day)) day = addDays(day);
    result.push({ order: e.order, day });
    occupied.add(day);
    day = addDays(day);
  }
  return result;
}
export function mayPublishAt(
  language: ArticleLanguage,
  day: string,
  now = Date.now(),
) {
  const delay = now - editorialNoon(language, day);
  // Never publish a missed slot as a late catch-up. Store and report actual latency.
  return (
    localDate(now, zones[language]) === day && delay >= 0 && delay <= 30000
  );
}
