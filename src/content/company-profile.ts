/** Authoritative source: company profile supplied by the company, 17 pages, October 2026. */
export const companyProfile = {
  id: "barmana",
  name: "بارمانا",
  tradeName: "گروه بارمانا",
  englishName: "Barmana Group",
  legalName: null,
  foundedAt: null,
  tagline: "نرم‌افزار، هوش مصنوعی و راهکارهای سازمانی",
  description:
    "گروه بارمانا نرم‌افزار اختصاصی، راهکارهای هوش مصنوعی و سامانه‌های سازمانی را متناسب با فرآیندهای کسب‌وکار طراحی و پیاده‌سازی می‌کند. از حمل‌ونقل و گمرک تا جذب سرمایه، خدمات حقوقی و پردازش اسناد، تحلیل، توسعه و یکپارچه‌سازی را در کنار آزمون، استقرار و پشتیبانی ارائه می‌دهیم.",
  shortDescription:
    "توسعه نرم‌افزار اختصاصی، راهکارهای هوش مصنوعی، پیاده‌سازی سامانه‌های برنامه‌ریزی منابع سازمان و مدیریت ارتباط با مشتری و یکپارچه‌سازی سیستم‌ها؛ از تحلیل نیاز تا استقرار و پشتیبانی.",
  story: [
    "گروه بارمانا در توسعه نرم‌افزار اختصاصی، هوش مصنوعی، پیاده‌سازی سامانه‌های سازمانی و یکپارچه‌سازی سیستم‌ها فعالیت می‌کند. خدمات ما تحلیل، طراحی، توسعه، آزمون، مستندسازی، استقرار و پشتیبانی را در بر می‌گیرد و بر اساس گردش کار هر کسب‌وکار تعریف می‌شود.",
    "پروژه‌های مستقیم بارمانا حوزه‌های حمل‌ونقل بین‌المللی و گمرک، جذب سرمایه، خدمات حقوقی، پردازش اسناد، پرو مجازی پوشاک و سلامت و ایمنی را پوشش می‌دهند. در معرفی هر پروژه، دامنه مشارکت و وضعیت واقعی اجرا به‌صورت جداگانه مشخص شده است.",
    "سوابق پیشین اعضای تیم در مجموعه‌هایی مانند ورمگ، سایلنت بریچ و شرکت لبنیات میعاد، پشتوانه تجربه ما در سامانه‌های سازمانی، امنیت و زیرساخت است. این سوابق، قرارداد مستقیم بارمانا با آن مجموعه‌ها محسوب نمی‌شوند.",
  ],
  advantages: [
    {
      id: "workflow",
      title: "متناسب با فرآیند کسب‌وکار",
      description:
        "تحلیل نیاز و طراحی راهکار بر اساس گردش کار و نقش‌های کاربران.",
      icon: "users",
    },
    {
      id: "intelligence",
      title: "هوش مصنوعی در کار واقعی",
      description:
        "دستیار تخصصی، پردازش سند و خروجی ساختاریافته در جریان کار سامانه‌ها.",
      icon: "sparkles",
    },
    {
      id: "integration",
      title: "تجربه یکپارچه‌سازی",
      description:
        "اتصال سامانه‌های سازمانی، داده‌ها و خدمات با تکیه بر سوابق اجرایی تیم.",
      icon: "server",
    },
    {
      id: "lifecycle",
      title: "پوشش چرخه اجرای نرم‌افزار",
      description: "از تحلیل و طراحی تا آزمون، مستندسازی، استقرار و پشتیبانی.",
      icon: "shield",
    },
  ],
  source: {
    file: "Barmana-Company-Profile-EN-With-Contacts.pdf",
    pages: 17,
    contentPage: 1,
  },
} as const;

interface CompanyContact {
  phone: string;
  phoneHref: string;
  mobile: string;
  mobileHref: string;
  email: string;
  website: string;
  address: string | null;
  mapUrl: string | null;
}
export const companyContact: CompanyContact = {
  phone: "03142291150",
  phoneHref: "tel:+983142291150",
  mobile: "09966008843",
  mobileHref: "tel:+989966008843",
  email: "info@bog.co.ir",
  website: "https://bog.co.ir/",
  address: null,
  mapUrl: null,
};
export const companySocialLinks = [
  {
    id: "telegram",
    label: "تلگرام رسمی بارمانا",
    href: "https://t.me/barmana_co",
  },
] as const;

// The profile's aggregate includes prior individual engagements, not 32 direct company contracts.
export const companyStatistics = {
  profileTotal: 32,
  domestic: 12,
  international: 20,
  completed: 25,
  active: 7,
  directProjects: 11,
  directCompleted: 4,
  teamEngagements: 21,
  explanation:
    "آمار رزومه شامل پروژه‌های مستقیم بارمانا و سوابق پیشین اعضای تیم است؛ همه موارد، قرارداد مستقیم شرکت نیستند.",
} as const;

export const brandAssets = {
  source: "/brand/barmana-official.jpeg",
  mark: "/brand/barmana-official-128.webp",
  mark2x: "/brand/barmana-official-256.webp",
  icon: "/brand/icon-32.png",
  apple: "/brand/apple-touch-icon.png",
  openGraph: "/brand/barmana-open-graph.png",
} as const;
