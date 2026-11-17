import type { NewsTopic } from "@/lib/news/types";
/** Public RSS/Atom endpoints actually checked on 2026-11-17; no publication quota. */
export const defaultNewsSources: readonly {
  id: string;
  name: string;
  url: string;
  topic: NewsTopic;
}[] = [
  {
    id: "openai",
    name: "OpenAI",
    url: "https://openai.com/news/rss.xml",
    topic: "ai",
  },
  {
    id: "google-ai",
    name: "Google AI",
    url: "https://blog.google/technology/ai/rss/",
    topic: "ai",
  },
  {
    id: "deepmind",
    name: "Google DeepMind",
    url: "https://deepmind.google/blog/rss.xml",
    topic: "ai",
  },
  {
    id: "stripe",
    name: "Stripe",
    url: "https://stripe.com/blog/feed.rss",
    topic: "fintech",
  },
  {
    id: "finextra",
    name: "Finextra",
    url: "https://www.finextra.com/rss/headlines.aspx",
    topic: "fintech",
  },
  {
    id: "ecb",
    name: "بانک مرکزی اروپا",
    url: "https://www.ecb.europa.eu/rss/press.html",
    topic: "business",
  },
  {
    id: "boe",
    name: "بانک انگلستان",
    url: "https://www.bankofengland.co.uk/rss/news",
    topic: "business",
  },
  {
    id: "fed",
    name: "فدرال‌رزرو",
    url: "https://www.federalreserve.gov/feeds/press_all.xml",
    topic: "business",
  },
  {
    id: "techcrunch",
    name: "TechCrunch",
    url: "https://techcrunch.com/feed/",
    topic: "technology",
  },
  {
    id: "verge",
    name: "The Verge",
    url: "https://www.theverge.com/rss/index.xml",
    topic: "technology",
  },
];
