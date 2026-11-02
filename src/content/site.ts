import {
  companyContact,
  companyProfile,
  companySocialLinks,
} from "@/content/company-profile";
export { portfolio } from "@/content/portfolio";

export type IconName =
  | "monitor"
  | "server"
  | "shopping-bag"
  | "users"
  | "chart"
  | "refresh"
  | "folder"
  | "sparkles"
  | "headphones"
  | "zap"
  | "messages"
  | "file"
  | "code"
  | "shield";

export interface Service {
  id: string;
  title: string;
  description: string;
  icon: IconName;
  details: string;
  features: readonly string[];
  category?: string;
  sourcePages?: readonly number[];
  featured?: boolean;
  sourceNote?: string;
}

export interface PortfolioProject {
  id: string;
  title: string;
  category: string;
  description: string;
  image: string;
  imageAlt: string;
  details: string;
  publicationApproved: boolean;
  categoryId?: string;
  technologies?: readonly string[];
  publicUrl?: string;
  websiteVerification?: {
    checkedAt: string;
    available: boolean;
    source: string;
  };
  sourceNote?: string;
  contribution?: "company" | "team";
  status?: "completed" | "in-development";
  sourcePages?: readonly number[];
  serviceIds?: readonly string[];
  features?: readonly string[];
  results?: string;
  period?: string;
  location?: string;
  organization?: string;
  originalTitle?: string;
  relatedProjectId?: string;
  coverKind?: "illustration" | "screenshot";
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  quote: string;
  avatar?: string;
  publicationApproved: true;
}

export const site = {
  name: companyProfile.name,
  tagline: companyProfile.tagline,
  description: companyProfile.description,
  contact: companyContact,
  socialLinks: companySocialLinks,
};

export const navigation = [
  { label: "خانه", href: "/" },
  { label: "خدمات", href: "/services" },
  { label: "نمونه‌کارها", href: "/portfolio" },
  { label: "درباره ما", href: "/about" },
  { label: "بلاگ", href: "/blog" },
  { label: "تماس با ما", href: "/contact" },
] as const;

export const services: readonly Service[] = [
  {
    id: "digital-menu",
    title: "منوی دیجیتال کافه و رستوران",
    icon: "shopping-bag",
    category: "راهکار کسب‌وکارهای کوچک",
    sourceNote:
      "خدمت و قیمت شروع بر اساس دستور تیم فروش، ۲ نوامبر ۲۰۲۶؛ امکانات بسته پس از نیازسنجی تأیید می‌شوند.",
    description:
      "منوی آنلاین با دسترسی از طریق کد کیوآر؛ دامنه امکانات متناسب با نیاز کافه یا رستوران شما.",
    details:
      "نوع نمایش منو، مدیریت آیتم‌ها و قیمت‌ها و امکانات افزوده در مرحله نیازسنجی مشخص می‌شوند. قیمت اعلام‌شده فقط نقطه شروع سرویس پایه است و شامل وعده تمام امکانات نیست.",
    features: [
      "بررسی ساختار و دسته‌بندی منو",
      "تعیین شیوه نمایش و مدیریت آیتم‌ها",
      "توافق بر امکانات، هزینه و شرایط راه‌اندازی",
    ],
  },
  {
    id: "website",
    title: "توسعه نرم‌افزار و وب‌سایت اختصاصی",
    icon: "monitor",
    category: "نرم‌افزار اختصاصی",
    featured: true,
    sourcePages: [1, 2, 3, 5, 6],
    description:
      "طراحی و توسعه سامانه و وب‌سایت بر اساس فرآیند و نیاز واقعی کسب‌وکار.",
    details:
      "از تحلیل نیاز و طراحی ساختار تا توسعه و ارائه دیجیتال خدمات، راهکار متناسب با گردش کار سازمان شکل می‌گیرد. تجربه مستقیم بارمانا شامل سامانه‌های حمل‌ونقل و گمرک، جذب سرمایه، حقوقی و معرفی خدمات تخصصی است.",
    features: [
      "تحلیل و طراحی بر اساس فرآیند کسب‌وکار",
      "پنل کاربران و فرم‌های درخواست خدمات",
      "طراحی و توسعه بستر دیجیتال معرفی خدمات",
    ],
  },
  {
    id: "backend",
    title: "توسعه بک‌اند و یکپارچه‌سازی",
    icon: "server",
    category: "نرم‌افزار اختصاصی",
    featured: true,
    sourcePages: [1, 2, 3, 9, 12],
    description:
      "اتصال فرم‌ها، پنل‌ها، داده‌ها و خدمات به یک جریان کاری منسجم.",
    details:
      "دامنه همکاری، توسعه خدمات پشت سامانه و هماهنگ‌کردن تبادل اطلاعات بین بخش‌ها است. پنل‌های مبتنی بر نقش، جریان بررسی درخواست و اتصال خدمات هوشمند با رعایت دسترسی از زمینه‌های ثبت‌شده در رزومه‌اند.",
    features: [
      "گردش اطلاعات میان پنل‌ها و بخش‌های ارائه خدمت",
      "یکپارچه‌سازی سامانه داخلی و تبادل داده",
      "اتصال خدمات هوشمند و تولید فایل به جریان کار",
    ],
  },
  {
    id: "portal",
    title: "پیاده‌سازی سامانه‌های سازمانی",
    icon: "users",
    category: "راهکارهای سازمانی",
    featured: true,
    sourcePages: [1, 7, 9, 10, 16],
    description:
      "راهکارهای برنامه‌ریزی منابع سازمان و مدیریت ارتباط با مشتری، متناسب با گردش کار.",
    details:
      "پیاده‌سازی و یکپارچه‌سازی سامانه‌های سازمانی از زمینه‌های فعالیت معرفی‌شده بارمانا است. سوابق اعضای تیم، برنامه‌ریزی اجرا، هماهنگی سفارشی‌سازی، آموزش و پشتیبانی سامانه‌های سازمانی را پوشش می‌دهد؛ این سوابق از پروژه‌های مستقیم شرکت متمایزند.",
    features: [
      "پیاده‌سازی و هماهنگی سفارشی‌سازی سامانه‌های سازمانی",
      "یکپارچه‌سازی گردش کار و داده بین بخش‌ها",
      "آموزش کاربران و هماهنگی پشتیبانی پس از استقرار",
    ],
  },
  {
    id: "ai",
    title: "راهکارها و دستیارهای هوش مصنوعی",
    icon: "sparkles",
    category: "هوش مصنوعی",
    featured: true,
    sourcePages: [1, 2, 3, 4, 5],
    description:
      "دستیار تخصصی، بازیابی دانش و تحلیل در جریان واقعی کار سامانه‌ها.",
    details:
      "راهکارهای هوش مصنوعی بارمانا شامل دستیارهای تخصصی حمل‌ونقل و گمرک، جذب سرمایه و حقوقی و تحلیل گردش کار سلامت و ایمنی است. دستیارها با محتوای مرتبط سامانه و ارجاع موارد تخصصی برای بررسی انسان طراحی می‌شوند. وضعیت توسعه هر محصول در صفحه پروژه مشخص است.",
    features: [
      "بازیابی اسناد و محتوای مرتبط برای پاسخ تخصصی",
      "راهنمای مرحله‌ای و تشخیص اطلاعات ناقص",
      "خلاصه‌سازی و آماده‌سازی پیش‌نویس برای بازبینی متخصص",
      "تحلیل گردش کار سلامت و ایمنی",
    ],
  },
  {
    id: "documents",
    title: "پردازش اسناد و خودکارسازی فرم‌ها",
    icon: "file",
    category: "هوش مصنوعی و اتوماسیون",
    featured: true,
    sourcePages: [3, 4, 5],
    description:
      "استخراج داده از سند، انتقال به فرم و تولید خروجی ساختاریافته.",
    details:
      "رزومه بارمانا، پردازش بلیت با بازشناسی نوری و پیش‌تکمیل فرم در فلای‌سوس و توسعه گردش دریافت و خلاصه‌سازی اسناد و اتصال تولید فایل در دستیارهای تخصصی را ثبت کرده است. دامنه هر راهکار با توجه به نوع سند و فرآیند مورد نیاز تعیین می‌شود.",
    features: [
      "بازشناسی نوری نویسه‌ها و استخراج اطلاعات لازم",
      "تطبیق داده استخراج‌شده با فیلدهای فرم",
      "سازمان‌دهی اسناد و آماده‌سازی خلاصه اولیه",
      "اتصال داده تأییدشده به تولید فایل ورد، اکسل و پی‌دی‌اف",
    ],
  },
  {
    id: "virtual-try-on",
    title: "تجربه دیجیتال پرو مجازی پوشاک",
    icon: "shopping-bag",
    category: "تجربه دیجیتال",
    featured: true,
    sourcePages: [4],
    description: "طراحی تجربه نمایش و پرو دیجیتال لباس پیش از انتخاب.",
    details:
      "بارمانا در پروژه رخ‌پوش روی تجربه پرو مجازی پوشاک و نمایش دیجیتال لباس پیش از انتخاب کار می‌کند. رخ‌پوش در حال توسعه است؛ قابلیت تجاری آماده یا نتیجه فروش برای آن اعلام نشده است.",
    features: [
      "طراحی تجربه دیجیتال پرو لباس",
      "نمایش پوشاک پیش از انتخاب",
      "توسعه راهکار در چارچوب کاربرد محصول",
    ],
  },
  {
    id: "infrastructure",
    title: "زیرساخت، شبکه و خدمات ابری",
    icon: "server",
    category: "زیرساخت فناوری",
    sourcePages: [1, 11, 13, 14, 15, 16, 17],
    description:
      "ارزیابی، نگهداری و بهبود زیرساخت با پشتوانه سوابق اجرایی اعضای تیم.",
    details:
      "سوابق پیشین اعضای تیم شامل شبکه و سرور، عملیات لینوکس، خدمات گوگل کلاد، مهاجرت ایمیل و پشتیبان‌گیری است. در همکاری جدید، دامنه ارزیابی، راه‌اندازی، پایش و پشتیبانی بر اساس نیاز و دسترسی‌های مجاز تعیین می‌شود.",
    features: [
      "ارزیابی زیرساخت و توصیه‌های بهبود",
      "عملیات شبکه، سرور و خدمات ابری",
      "پایش عملکرد، به‌روزرسانی و مدیریت وصله",
      "مهاجرت ایمیل و پشتیبان‌گیری خودکار",
    ],
  },
  {
    id: "quality",
    title: "آزمون نرم‌افزار و مستندسازی",
    icon: "shield",
    category: "کیفیت و اجرای نرم‌افزار",
    sourcePages: [1, 7, 8, 12, 14, 15],
    description: "کنترل کیفیت و مستندات اجرا، از نیازسنجی تا آزمون و پذیرش.",
    details:
      "آزمون و مستندسازی بخشی از چرخه خدمات بارمانا است. تجربه اعضای تیم، آزمون عملکردی و رگرسیون و پذیرش کاربر، برنامه اجرا، پایش ریسک و گزارش پیشرفت را پوشش می‌دهد.",
    features: [
      "تحلیل نیاز و تعریف محدوده و تحویل‌دادنی‌ها",
      "طراحی و اجرای آزمون عملکردی و رگرسیون",
      "هماهنگی آزمون سیستم و پذیرش کاربر",
      "مستندسازی و گزارش پیشرفت و ریسک اجرا",
    ],
  },
  {
    id: "support",
    title: "استقرار، آموزش و پشتیبانی",
    icon: "headphones",
    category: "عملیات و پشتیبانی",
    sourcePages: [1, 8, 10, 14, 15, 16, 17],
    description: "همراهی در راه‌اندازی، آموزش استفاده و رسیدگی به مسائل فنی.",
    details:
      "خدمات چرخه نرم‌افزار بارمانا، استقرار و پشتیبانی را نیز شامل می‌شود. دامنه و زمان ارائه خدمت بر اساس پروژه و توافق تعیین می‌شود؛ پشتیبانی شبانه‌روزی یا زمان پاسخ ثابت بدون قرارداد اعلام نمی‌شود.",
    features: [
      "هماهنگی راه‌اندازی و استقرار سامانه",
      "آموزش کاربران و تیم‌های مرتبط",
      "پشتیبانی فنی و رسیدگی به مسائل عملیاتی",
      "هماهنگی نگهداری و به‌روزرسانی بر اساس توافق",
    ],
  },
];

export const legacyServiceRedirects: Readonly<Record<string, string>> = {
  ecommerce: "/services",
  seo: "/services",
  redesign: "/services/backend",
};

export const processSteps = [
  {
    number: "۰۱",
    title: "مشاوره و تحلیل نیازها",
    description:
      "نیازهای شما را می‌شنویم و راهکار مناسب را با هم پیدا می‌کنیم.",
    icon: "messages",
  },
  {
    number: "۰۲",
    title: "طراحی و برنامه‌ریزی",
    description: "نقشه راه، معماری و تجربه کاربری پروژه را طراحی می‌کنیم.",
    icon: "file",
  },
  {
    number: "۰۳",
    title: "توسعه و اجرا",
    description:
      "با توسعه مرحله‌ای و کنترل کیفیت، ایده را به محصول تبدیل می‌کنیم.",
    icon: "code",
  },
  {
    number: "۰۴",
    title: "تحویل و پشتیبانی",
    description: "تحویل، آموزش و پشتیبانی، متناسب با توافق و نیاز پروژه شما.",
    icon: "shield",
  },
] as const;

export const testimonials: readonly Testimonial[] = [];

// These are explicitly disclosed capability illustrations, never client projects.
export const interfacePreviews = [
  {
    id: "commerce",
    title: "تجربه‌ای ساده برای خرید آنلاین",
    category: "فروشگاه اینترنتی",
    description: "از کشف محصول تا یک خرید آسان",
    serviceId: "website",
  },
  {
    id: "analytics",
    title: "تصویری روشن از کسب‌وکار",
    category: "داشبورد مدیریتی",
    description: "اطلاعات یکپارچه، تصمیم‌های دقیق‌تر",
    serviceId: "portal",
  },
  {
    id: "booking",
    title: "مسیر کوتاه‌تر از جست‌وجو تا رزرو",
    category: "سامانه رزرو",
    description: "یک تجربه منسجم و کاربرمحور",
    serviceId: "website",
  },
] as const;

export type PreviewKind = (typeof interfacePreviews)[number]["id"];

export const legalContent = {
  privacy: {
    title: "حریم خصوصی",
    paragraphs: [
      "این نسخه از وب‌سایت از ابزار تحلیل رفتار، کوکی تبلیغاتی یا سرویس رهگیری شخص ثالث استفاده نمی‌کند.",
      "اطلاعات فرم پس از انتخاب دکمه ارسال، از طریق ایمیل شرکت برای بررسی درخواست به تیم بارمانا فرستاده می‌شود. اطلاعات فرم در حافظه دائمی مرورگر ذخیره نمی‌شود؛ لطفاً رمز عبور، اطلاعات پرداخت یا اسناد محرمانه در فرم وارد نکنید.",
      "در صورت ارسال خلاصه محاسبه‌گر، انتخاب‌های پروژه نیز همراه درخواست ایمیل می‌شوند. درخواست‌ها از مسیر ایمیل برای پیگیری همکاری در اختیار تیم بارمانا قرار می‌گیرند؛ برای پرسش درباره اطلاعات ارسالی از راه‌های تماس رسمی استفاده کنید.",
    ],
  },
  terms: {
    title: "شرایط استفاده",
    paragraphs: [
      "محتوای این صفحه برای آشنایی با خدمات بارمانا ارائه شده است. دامنه خدمات، زمان‌بندی، هزینه و شرایط پشتیبانی هر پروژه در قرارداد جداگانه تعیین می‌شود.",
      "پیش‌نمایش‌های رابط کاربری، تصویرسازی مفهومی توانمندی‌ها هستند و به‌عنوان پروژه اجراشده یا تأیید مشتری ارائه نمی‌شوند.",
      "تمامی حقوق محتوای اختصاصی و طراحی این وب‌سایت برای بارمانا محفوظ است.",
    ],
  },
  blog: {
    title: "یادداشت‌های بارمانا",
    paragraphs: [
      "مطالب این بخش پس از آماده‌سازی و بررسی منتشر می‌شوند. در حال حاضر مقاله‌ای برای نمایش وجود ندارد.",
      "برای آشنایی با زمینه‌های فعالیت بارمانا، می‌توانید خدمات و فرآیند همکاری را در همین صفحه ببینید.",
    ],
  },
} as const;
