import type { ArticleLanguage } from "@/lib/cms/types";
import { addDays, localDate, zonedTime, validDate } from "./time";
import { zones } from "./types";
import type { ContentNode } from "@/lib/cms/types";
import { documentText, walkDocument } from "@/lib/cms/document";
import {
  editorialClocks,
  editorialPreflightMinutes,
  isEditorialClock,
} from "./editorial-policy";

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

/** Technical SEO gate; it does not claim factual accuracy or a ranking. */
export function reviewEditorialSeo(article: {
  seoTitle: string;
  metaDescription: string;
  excerpt: string;
  category: string;
  tags: string[];
  document: ContentNode;
}) {
  if (
    typeof article.seoTitle !== "string" ||
    article.seoTitle.trim().length < 15 ||
    article.seoTitle.length > 65 ||
    typeof article.metaDescription !== "string" ||
    article.metaDescription.trim().length < 70 ||
    article.metaDescription.length > 170 ||
    typeof article.excerpt !== "string" ||
    article.excerpt.trim().length < 60 ||
    !article.category?.trim() ||
    !Array.isArray(article.tags) ||
    article.tags.length < 1 ||
    article.tags.length > 6 ||
    article.tags.some((tag) => typeof tag !== "string" || !tag.trim()) ||
    new Set(article.tags.map((tag) => tag.trim().toLowerCase())).size !==
      article.tags.length
  )
    throw Error(
      "Editorial SEO metadata is incomplete or outside the quality limits.",
    );
  const internal = new Set<string>();
  for (const node of walkDocument(article.document)) {
    for (const mark of node.marks || []) {
      if (mark.type !== "link" || !mark.attrs?.href.startsWith("/")) continue;
      const href = mark.attrs.href;
      const url = new URL(href, "https://bog.co.ir");
      if (
        url.origin !== "https://bog.co.ir" ||
        /[\\\r\n]/.test(href) ||
        /^\/(api|admin|_next)(\/|$)/.test(url.pathname)
      )
        throw Error("An editorial link targets an unsafe or private route.");
      if (documentText(node).trim()) internal.add(url.pathname);
    }
  }
  if (internal.size < 3)
    throw Error(
      "Each article requires three distinct relevant public internal links.",
    );
  return { internalLinks: [...internal] };
}

export function editorialNoon(language: ArticleLanguage, day: string) {
  return zonedTime(day, "12:00", zones[language]);
}
export function editorialAt(
  language: ArticleLanguage,
  day: string,
  clock: string,
) {
  if (!isEditorialClock(clock))
    throw Error("Unknown editorial publication slot.");
  return zonedTime(day, clock, zones[language]);
}
export function publicationWindow(language: ArticleLanguage, now = Date.now()) {
  const day = localDate(now, zones[language]);
  const clock =
      editorialClocks.find(
        (clock) => editorialAt(language, day, clock) >= now,
      ) ?? editorialClocks[editorialClocks.length - 1],
    at = editorialAt(language, day, clock),
    remaining = at - now;
  return {
    day,
    clock,
    at,
    remaining,
    eligible:
      remaining >= editorialPreflightMinutes.min * 60000 &&
      remaining <= editorialPreflightMinutes.max * 60000,
  };
}

export function publicationSlot(
  language: ArticleLanguage,
  publishedAt: number,
) {
  const day = localDate(publishedAt, zones[language]);
  const clock =
    [...editorialClocks]
      .reverse()
      .find((clock) => editorialAt(language, day, clock) <= publishedAt) ??
    editorialClocks[0];
  return { day, clock };
}

/** Replans only unpublished entries; explicit deferrals remain a lower bound. */
export function planEditorialSlots(
  entries: { key: string; order: number; status: string; notBefore?: string }[],
  language: ArticleLanguage,
  now = Date.now(),
  occupied: { day: string; clock: string }[] = [],
) {
  const used = new Set(occupied.map((s) => `${s.day}/${s.clock}`));
  let day = localDate(now, zones[language]),
    index = 0;
  const result: { key: string; day: string; clock: string }[] = [];
  for (const entry of entries
    .filter((e) => e.status !== "published")
    .sort((a, b) => a.order - b.order || a.key.localeCompare(b.key))) {
    if (entry.notBefore && !Number.isFinite(Date.parse(entry.notBefore)))
      throw Error("Invalid editorial deferral.");
    let assigned = false;
    while (!assigned) {
      const clock = editorialClocks[index],
        at = editorialAt(language, day, clock);
      if (
        at >= now - 30000 &&
        !used.has(`${day}/${clock}`) &&
        (!entry.notBefore || at >= Date.parse(entry.notBefore))
      ) {
        result.push({ key: entry.key, day, clock });
        used.add(`${day}/${clock}`);
        assigned = true;
      }
      index++;
      if (index === editorialClocks.length) {
        index = 0;
        day = addDays(day);
      }
    }
  }
  return result;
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
  clock = "12:00",
) {
  const delay = now - editorialAt(language, day, clock);
  // Never publish a missed slot as a late catch-up. Store and report actual latency.
  return (
    localDate(now, zones[language]) === day && delay >= 0 && delay <= 30000
  );
}
