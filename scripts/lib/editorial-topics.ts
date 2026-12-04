import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { TopicInput } from "../../src/lib/content-automation/types";
import {
  normalizeTopic,
  parseTopics,
} from "../../src/lib/content-automation/topics";

/** The owner delegated new topic discovery on 19 November 2026. */
export async function editorialTopics(root: string) {
  const original = parseTopics(
    await readFile(
      resolve(root, "assets/content/owner-topics-20261117.txt"),
      "utf8",
    ),
    "txt",
  ).map((topic) => ({ ...topic, order: topic.order! * 10 }));
  let discovered: TopicInput[];
  try {
    discovered = parseTopics(
      await readFile(
        resolve(root, "assets/content/editorial-discovered-topics.json"),
        "utf8",
      ),
      "json",
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    discovered = [];
  }
  const seen = new Set<string>();
  const orders = new Set<string>();
  return [...original, ...discovered].map((topic) => {
    const key = `${topic.language}:${normalizeTopic(topic.title)}`;
    if (seen.has(key))
      throw Error("Duplicate editorial topic in source files.");
    seen.add(key);
    if (!topic.order)
      throw Error("Editorial topics require an explicit order.");
    const orderKey = `${topic.language}:${topic.order}`;
    if (orders.has(orderKey))
      throw Error("Editorial topics require a unique order in each language.");
    orders.add(orderKey);
    return topic;
  });
}
