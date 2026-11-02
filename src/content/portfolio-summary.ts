import { portfolio } from "./portfolio";
import { summarizeProjects } from "@/lib/project-statistics";

export const companyStatistics = {
  ...summarizeProjects(portfolio),
  explanation:
    "پروژه‌های مستقیم بارمانا از سوابق پیشین اعضای تیم جدا هستند؛ تعدادها فقط از رکوردهای تأییدشده و قابل انتشار محاسبه می‌شوند.",
} as const;
