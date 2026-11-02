import type { PortfolioProject } from "@/content/site";

export const portfolioDomains = [
  { id: "custom", title: "سامانه‌های اختصاصی" },
  { id: "ai", title: "هوش مصنوعی" },
  { id: "website", title: "وب‌سایت و معرفی خدمات" },
  { id: "automation", title: "پردازش اسناد" },
  { id: "enterprise", title: "سامانه‌های سازمانی" },
  { id: "infrastructure", title: "زیرساخت و شبکه" },
  { id: "delivery", title: "هماهنگی اجرای فناوری" },
] as const;
type Domain = (typeof portfolioDomains)[number]["id"];
const originalTitles: Readonly<Record<string, string>> = {
  gomrok: "Gomrok",
  "gomrok-ai": "Gomrok AI assistant",
  obc: "OBC",
  "obc-ai": "OBC AI assistant",
  adlyar: "Adlyar",
  "adlyar-ai": "Adlyar AI assistant",
  "rokh-poosh": "Rokh Poosh",
  "niva-safe": "Niva Safe",
  flysos: "Flysos",
  "rahbord-tejarat": "Rahbord Tejarat",
  "saba-tarkhis": "Saba Tarkhis",
};
type RecordInput = Omit<
  PortfolioProject,
  "image" | "imageAlt" | "category" | "publicationApproved" | "categoryId"
> & { categoryId: Domain; image?: string; imageAlt?: string };
function record(input: RecordInput): PortfolioProject {
  return {
    ...input,
    originalTitle:
      input.originalTitle ?? originalTitles[input.id] ?? input.organization,
    category: portfolioDomains.find((domain) => domain.id === input.categoryId)!
      .title,
    image: input.image ?? `/images/projects/${input.id}.webp`,
    imageAlt:
      input.imageAlt ??
      `کاور مفهومی ${input.title}؛ تصویر واقعی رابط کاربری پروژه نیست.`,
    coverKind: input.coverKind ?? "illustration",
    publicationApproved: true,
  };
}

/** Profile entries and explicitly approved company additions; supplementary sources are recorded per item. */
export const portfolio: readonly PortfolioProject[] = [
  record({
    id: "kth",
    originalTitle: "KTH",
    title: "KTH؛ کاتالوگ آنلاین قطعات خودرو",
    categoryId: "website",
    contribution: "company",
    status: "completed",
    serviceIds: ["website"],
    description:
      "وب‌سایت KTHpart برای معرفی و مرور قطعات خودرو؛ پروژه تکمیل‌شده بارمانا با تأیید کارفرما.",
    details:
      "وب‌سایت عمومی KTHpart، کاتالوگ قطعات و دسته‌بندی مرتبط با خودروها را معرفی می‌کند. نام پروژه، نشانی عمومی و تکمیل‌شدن آن از سوی کارفرما تأیید شده‌اند. فناوری، دامنه دقیق امکانات تحویلی و نتیجه تجاری بدون منبع جداگانه اعلام نمی‌شوند.",
    sourceNote:
      "تأیید نام، نشانی و تکمیل پروژه توسط کارفرما؛ بررسی وب‌سایت عمومی در ۲ نوامبر ۲۰۲۶.",
    publicUrl: "https://kthpart.ir/",
    websiteVerification: {
      checkedAt: "2026-11-02",
      available: true,
      source: "نشانی ارائه‌شده کارفرما؛ پاسخ HTTPS ۲۰۰ با اعتبارسنجی TLS",
    },
    image: "/images/project-captures/kth.webp",
    imageAlt: "نمای واقعی صفحه اصلی وب‌سایت KTHpart در ۲ نوامبر ۲۰۲۶",
    coverKind: "screenshot",
  }),
  record({
    id: "lalezar",
    originalTitle: "لاله‌زار پارسه",
    title: "لاله‌زار پارسه؛ فروشگاه تجهیزات روشنایی",
    categoryId: "website",
    contribution: "company",
    status: "completed",
    serviceIds: ["website"],
    description:
      "وب‌سایت لاله‌زار پارسه در حوزه تجهیزات روشنایی؛ پروژه تکمیل‌شده بارمانا با تأیید کارفرما.",
    details:
      "وب‌سایت عمومی لاله‌زار پارسه به معرفی و عرضه تجهیزات روشنایی اختصاص دارد. نام پروژه، دامنه و تکمیل‌شدن آن به تأیید کارفرما رسیده است. شرح فنی و جزئیات قرارداد یا نتایج تجاری تا دریافت اطلاعات معتبر منتشر نمی‌شوند.",
    sourceNote:
      "تأیید نام، نشانی و تکمیل پروژه توسط کارفرما؛ بررسی وب‌سایت عمومی در ۲ نوامبر ۲۰۲۶.",
    publicUrl: "https://lalezar-parse.ir/",
    websiteVerification: {
      checkedAt: "2026-11-02",
      available: true,
      source: "نشانی ارائه‌شده کارفرما؛ پاسخ HTTPS ۲۰۰ با اعتبارسنجی TLS",
    },
    image: "/images/project-captures/lalezar.webp",
    imageAlt: "نمای واقعی صفحه اصلی وب‌سایت لاله‌زار پارسه در ۲ نوامبر ۲۰۲۶",
    coverKind: "screenshot",
  }),
  record({
    id: "gomrok",
    title: "گمرک؛ سامانه حمل‌ونقل و خدمات گمرکی",
    categoryId: "custom",
    contribution: "company",
    status: "in-development",
    sourcePages: [1],
    serviceIds: ["website", "backend"],
    description:
      "سامانه در حال توسعه برای درخواست حمل‌ونقل بین‌المللی، ترانزیت و خدمات گمرکی.",
    details:
      "دامنه کار بارمانا شامل طراحی پنل بر اساس نقش کاربران و خدمات، فرم‌های درخواست و جریان اطلاعات بین کاربران و بخش‌های ارائه خدمت است.",
    features: [
      "طراحی پنل‌های مبتنی بر نقش",
      "توسعه فرم و گردش درخواست خدمات",
      "یکپارچه‌سازی خدمات هوشمند در جریان‌های مجاز",
    ],
  }),
  record({
    id: "gomrok-ai",
    title: "دستیار هوشمند گمرک",
    categoryId: "ai",
    contribution: "company",
    status: "in-development",
    sourcePages: [2],
    relatedProjectId: "gomrok",
    serviceIds: ["ai", "backend"],
    description:
      "دستیار در حال توسعه برای گفت‌وگوی تخصصی و پشتیبانی کاربران حمل‌ونقل و گمرک.",
    details:
      "پاسخ‌ها با بازیابی اسناد و محتوای مرتبط سامانه آماده می‌شوند و موضوعات تخصصی به کارشناس انسانی ارجاع می‌یابند. اتصال پنل‌ها و خدمات، تابع کنترل دسترسی است.",
    features: [
      "بازیابی اسناد مرتبط برای پاسخ متکی بر محتوای سامانه",
      "اتصال پنل‌ها و خدمات مجاز با کنترل دسترسی",
      "گردش ارجاع به متخصص و خدمات گزارش و فایل",
    ],
  }),
  record({
    id: "obc",
    title: "سامانه خدمات جذب سرمایه OBC",
    categoryId: "custom",
    contribution: "company",
    status: "in-development",
    sourcePages: [2],
    serviceIds: ["website", "backend"],
    description:
      "سامانه در حال توسعه برای خدمات جذب سرمایه و مدیریت درخواست‌ها.",
    details:
      "بارمانا روی دریافت مرحله‌ای اطلاعات و اسناد، سامان‌دهی درخواست‌ها و اتصال فرم‌ها و پنل کاربران به گردش بررسی کار می‌کند. این پروژه در رزومه به‌عنوان سامانه جذب سرمایه معرفی شده است.",
    features: [
      "فرم‌های درخواست و جمع‌آوری مرحله‌ای اسناد",
      "پنل کاربران و سازمان‌دهی درخواست‌ها",
      "راهنمای هوشمند تکمیل درخواست",
    ],
  }),
  record({
    id: "obc-ai",
    title: "دستیار هوشمند OBC",
    categoryId: "ai",
    contribution: "company",
    status: "in-development",
    sourcePages: [3],
    relatedProjectId: "obc",
    serviceIds: ["ai", "documents"],
    description:
      "راهنمای مرحله‌ای تکمیل فرم جذب سرمایه و آماده‌سازی خروجی ساختاریافته.",
    details:
      "دستیار با محتوای اختصاصی OBC، اطلاعات را جمع‌آوری می‌کند، فیلدهای ناقص را تشخیص می‌دهد و اصلاح آن‌ها را درخواست می‌کند. اتصال داده تأییدشده به خدمات تولید فایل در حال توسعه است.",
    features: [
      "پرسش مرحله‌ای و کنترل ورود و ویرایش داده",
      "تشخیص اطلاعات ناقص و راهنمای تکمیل فرم",
      "اتصال به تولید فایل ورد، اکسل و پی‌دی‌اف",
    ],
  }),
  record({
    id: "adlyar",
    title: "عدل‌یار؛ سامانه خدمات حقوقی و داوری",
    categoryId: "custom",
    contribution: "company",
    status: "in-development",
    sourcePages: [3],
    serviceIds: ["website", "documents"],
    description:
      "سامانه در حال توسعه برای درخواست خدمات حقوقی، وکالت و داوری و سازمان‌دهی پرونده‌ها.",
    details:
      "دامنه پروژه شامل دریافت درخواست، ساختار اطلاعات و اسناد پرونده و ارتباط کاربران با متخصص مرتبط است. پشتیبانی هوشمند برای آماده‌سازی اولیه پرونده نیز در دامنه توسعه قرار دارد.",
    features: [
      "دریافت درخواست و ساختار اطلاعات پرونده",
      "سامان‌دهی اسناد و ارتباط کاربر و متخصص",
      "پشتیبانی هوشمند آماده‌سازی اولیه پرونده",
    ],
  }),
  record({
    id: "adlyar-ai",
    title: "دستیار هوشمند عدل‌یار",
    categoryId: "ai",
    contribution: "company",
    status: "in-development",
    sourcePages: [4],
    relatedProjectId: "adlyar",
    serviceIds: ["ai", "documents"],
    description:
      "دستیار در حال توسعه برای مرور اولیه اسناد و آماده‌سازی خلاصه پرونده.",
    details:
      "اسناد دریافت و اطلاعات آن‌ها استخراج و خلاصه می‌شوند. محتوای بازیابی‌شده به تهیه پیش‌نویس گزارش و مکاتبات برای بازبینی متخصص حقوقی یا داور کمک می‌کند؛ خروجی، جایگزین بررسی متخصص نیست.",
    features: [
      "دریافت، سازمان‌دهی و خلاصه اولیه اسناد",
      "بازیابی منابع و تهیه پیش‌نویس برای بازبینی متخصص",
      "اتصال خروجی ورد و پی‌دی‌اف به خدمت تولید فایل",
    ],
  }),
  record({
    id: "rokh-poosh",
    title: "رخ‌پوش؛ پرو مجازی پوشاک",
    categoryId: "custom",
    contribution: "company",
    status: "in-development",
    sourcePages: [4],
    serviceIds: ["virtual-try-on"],
    description:
      "سامانه در حال توسعه برای تجربه دیجیتال پرو لباس پیش از انتخاب.",
    details:
      "بارمانا در حال توسعه تجربه پرو مجازی پوشاک و نمایش دیجیتال لباس پیش از انتخاب است. رزومه، فناوری مشخص یا شاخص تجاری برای این محصول اعلام نکرده است.",
    features: [
      "توسعه تجربه پرو مجازی پوشاک",
      "نمایش دیجیتال لباس پیش از انتخاب",
    ],
  }),
  record({
    id: "niva-safe",
    title: "نیوا سیف؛ تحلیل فرآیندهای سلامت و ایمنی",
    categoryId: "ai",
    contribution: "company",
    status: "completed",
    sourcePages: [5],
    serviceIds: ["ai", "website"],
    period: "مه/ژوئن ۲۰۲۶ تا اوت/سپتامبر ۲۰۲۶",
    description:
      "سامانه تکمیل‌شده مرور و تحلیل گردش کار سلامت و ایمنی با کمک هوش مصنوعی.",
    details:
      "دامنه پروژه بر فرآیند بازبینی گردش کار، تحلیل مبتنی بر هوش مصنوعی و نمایش نتایج به کاربران متمرکز بوده است. بازه ماه‌ها مطابق دقت ثبت‌شده در رزومه حفظ شده است.",
    features: [
      "پیاده‌سازی فرآیند بازبینی گردش کار سلامت و ایمنی",
      "تحلیل مبتنی بر هوش مصنوعی در فرآیند",
      "نمایش خروجی مرور و تحلیل در سامانه",
    ],
    results:
      "سامانه بازبینی و تحلیل گردش کار با نمایش نتایج به کاربر تکمیل شده است.",
  }),
  record({
    id: "flysos",
    title: "فلای‌سوس؛ پردازش بلیت و تکمیل خودکار فرم",
    categoryId: "automation",
    contribution: "company",
    status: "completed",
    sourcePages: [5],
    serviceIds: ["documents", "backend"],
    technologies: ["بازشناسی نوری نویسه‌ها (OCR)"],
    description:
      "توسعه مؤلفه خواندن بلیت و انتقال اطلاعات به فرم در بستر حقوق مسافران.",
    details:
      "مشارکت بارمانا در فلای‌سوس، مؤلفه پردازش بلیت و پیش‌تکمیل فرم بوده است؛ نه ادعای ساخت کل پلتفرم. این مؤلفه اطلاعات لازم را با بازشناسی نوری نویسه‌ها استخراج و به فیلدهای متناظر منتقل می‌کند.",
    features: [
      "خواندن بلیت و استخراج داده لازم با بازشناسی نوری",
      "تطبیق اطلاعات استخراج‌شده با فیلدهای فرم",
      "انتقال داده و خودکارسازی بخشی از ورود اطلاعات",
    ],
    results: "مؤلفه پردازش بلیت و ورود خودکار داده فرم تحویل شده است.",
  }),
  record({
    id: "rahbord-tejarat",
    title: "راهبرد تجارت؛ معرفی خدمات حمل‌ونقل",
    categoryId: "website",
    contribution: "company",
    status: "completed",
    sourcePages: [6],
    serviceIds: ["website"],
    description:
      "طراحی و توسعه بستر دیجیتال معرفی خدمات حمل‌ونقل جاده‌ای بین‌المللی.",
    details:
      "بارمانا ساختار معرفی مجموعه و خدمات لجستیکی راهبرد تجارت را سامان داده و محتوای تخصصی متناسب با خدمات آن را در بستر دیجیتال پیاده‌سازی کرده است.",
    features: [
      "ساختار معرفی شرکت و خدمات حمل‌ونقل جاده‌ای",
      "پیاده‌سازی محتوای تخصصی خدمات در بستر دیجیتال",
    ],
    results: "بستر دیجیتال معرفی خدمات مجموعه تکمیل شده است.",
  }),
  record({
    id: "saba-tarkhis",
    title: "صبا ترخیص؛ خدمات ترخیص کشنده",
    categoryId: "website",
    contribution: "company",
    status: "completed",
    sourcePages: [6],
    serviceIds: ["website"],
    description: "طراحی و توسعه بستر دیجیتال معرفی خدمات تخصصی ترخیص کشنده.",
    details:
      "دامنه کار بارمانا سامان‌دهی معرفی خدمات ترخیص کشنده و ارائه روشن اطلاعات تخصصی صبا ترخیص در بستر دیجیتال بوده است.",
    features: [
      "ساختار معرفی خدمات ترخیص کشنده",
      "پیاده‌سازی ارائه دیجیتال اطلاعات خدمات",
    ],
    results: "بستر دیجیتال معرفی خدمات تخصصی صبا ترخیص تکمیل شده است.",
  }),
  record({
    id: "vermeg-integration",
    title: "ورمگ؛ یکپارچه‌سازی سامانه‌های بانکی و بیمه",
    organization: "VERMEG for Banking & Insurance Software",
    categoryId: "enterprise",
    contribution: "team",
    status: "completed",
    sourcePages: [7],
    period: "اکتبر ۲۰۲۴ تا آوریل ۲۰۲۵",
    location: "آمستردام، هلند",
    serviceIds: ["portal", "quality"],
    description:
      "سابقه عضو تیم در برنامه‌ریزی اجرا و هماهنگی آزمون و پذیرش سامانه‌های بانکی و بیمه.",
    details:
      "مسئولیت عضو تیم شامل برنامه اجرا، زمان‌بندی و تخصیص منابع، هماهنگی آزمون سیستم و پذیرش کاربر با تیم تضمین کیفیت، پایش ریسک و ارتباط با ذی‌نفعان بوده است.",
    features: [
      "برنامه‌ریزی اجرا و منابع در محدوده توافق‌شده",
      "هماهنگی آزمون سیستم و پذیرش کاربر",
      "مستندسازی، گزارش پیشرفت و ارتباط با ذی‌نفعان",
    ],
    results: "برنامه اجرا، مستندات پیشرفت و هماهنگی آزمون و پذیرش.",
  }),
  record({
    id: "scn-delivery",
    title: "شبکه مشاوره جست‌وجو؛ اجرای پروژه‌های فناوری",
    organization: "SCN - Search Consulting Network",
    categoryId: "delivery",
    contribution: "team",
    status: "completed",
    sourcePages: [8],
    period: "اکتبر ۲۰۲۴ تا آوریل ۲۰۲۵",
    location: "شارلوت، کارولینای شمالی، آمریکا",
    serviceIds: ["quality", "support"],
    technologies: ["Microsoft Office", "SharePoint"],
    description:
      "سابقه عضو تیم در هماهنگی اجرای فناوری برای صنایع الکترونیک و خودرو.",
    details:
      "دامنه مسئولیت شامل برنامه‌ریزی مراحل اجرا و منابع، هماهنگی تیم‌های تخصصی، پایش زمان و کیفیت، شناسایی ریسک و ارتباط با مشتری در طول اجرا بوده است.",
    features: [
      "برنامه مراحل اجرا، منابع و نقاط کنترل",
      "پایش عملکرد، ریسک و اقدامات اصلاحی",
      "مستندسازی و گزارش با آفیس و شیرپوینت",
    ],
    results: "برنامه اجرا، نقاط کنترل پروژه، مستندات و گزارش‌ها.",
  }),
  record({
    id: "appsfactory-vip",
    title: "اپس‌فکتوری؛ پیاده‌سازی مدیریت مشتریان ویژه",
    organization: "Appsfactory",
    categoryId: "enterprise",
    contribution: "team",
    status: "completed",
    sourcePages: [8],
    period: "اکتبر ۲۰۲۴ تا آوریل ۲۰۲۵",
    location: "لایپزیگ، آلمان",
    serviceIds: ["portal", "quality"],
    description:
      "سابقه عضو تیم در تحلیل نیاز، هماهنگی توسعه و آزمون برنامه مدیریت مشتریان ویژه.",
    details:
      "نیازهای عملکردی و غیرعملکردی جمع‌آوری شده و طراحی با تیم توسعه هماهنگ شده است. مسئولیت، آزمون عملکردی و رگرسیون و پذیرش کاربر، آموزش و پشتیبانی راه‌اندازی را نیز پوشش داده است.",
    features: [
      "جمع‌آوری نیاز و هماهنگی طراحی و توسعه",
      "طراحی و اجرای آزمون عملکردی، رگرسیون و پذیرش",
      "آموزش، پشتیبانی راه‌اندازی و دریافت بازخورد",
    ],
    results: "پیاده‌سازی برنامه با کنترل کیفیت، آموزش و پشتیبانی راه‌اندازی.",
  }),
  record({
    id: "silent-breach-erp-pwa",
    title: "سایلنت بریچ؛ یکپارچه‌سازی سامانه سازمانی و وب‌اپ",
    organization: "Silent Breach",
    categoryId: "enterprise",
    contribution: "team",
    status: "completed",
    sourcePages: [9],
    period: "سپتامبر ۲۰۲۴ تا آوریل ۲۰۲۵",
    location: "منطقه نیویورک، آمریکا",
    serviceIds: ["portal", "backend"],
    technologies: ["ERP", "PWA"],
    description:
      "سابقه عضو تیم در اجرای سامانه برنامه‌ریزی منابع سازمان و وب‌اپ پیش‌رونده برای خدمات امنیت سایبری.",
    details:
      "این سابقه شامل نقشه راه از شناسایی نیاز تا راه‌اندازی، سفارشی‌سازی گردش کار، یکپارچه‌سازی با سامانه‌های داخلی، تبادل داده و گزارش‌دهی است.",
    features: [
      "نقشه راه اجرا از نیازسنجی تا راه‌اندازی",
      "سفارشی‌سازی ماژول‌ها و اتصال وب‌اپ به سامانه داخلی",
      "هماهنگی گزارش، تبادل داده و بازخورد ذی‌نفعان",
    ],
    results:
      "اجرای سامانه سازمانی و وب‌اپ با ماژول‌های سفارشی و یکپارچه‌سازی داخلی.",
  }),
  record({
    id: "pyramid-hr-erp",
    title: "پیرامید؛ یکپارچه‌سازی فرآیند منابع انسانی",
    organization: "Pyramid Consulting, Inc",
    categoryId: "enterprise",
    contribution: "team",
    status: "completed",
    sourcePages: [9],
    period: "سپتامبر ۲۰۲۴ تا اکتبر ۲۰۲۴",
    location: "هند",
    serviceIds: ["portal", "support"],
    technologies: ["ERP"],
    description:
      "سابقه عضو تیم در پیاده‌سازی و سفارشی‌سازی فرآیندهای منابع انسانی در سامانه سازمانی.",
    details:
      "دامنه مسئولیت شامل سامان‌دهی داده استخدام، حقوق و دستمزد، ارزیابی عملکرد و مزایا، آموزش کاربران منابع انسانی و هماهنگی تغییرات با تأمین‌کننده سامانه با توجه به امنیت داده کارکنان بوده است.",
    features: [
      "سامان‌دهی اطلاعات و فرآیند منابع انسانی",
      "آموزش کارکنان و رفع مسائل کاربری سامانه",
      "توجه به امنیت داده و هماهنگی تغییرات با تأمین‌کننده",
    ],
    results:
      "کارکردهای منابع انسانی و داده سازمان‌یافته کارکنان همراه آموزش و پشتیبانی.",
  }),
  record({
    id: "insight-global-erp-crm",
    title: "اینسایت گلوبال؛ پیاده‌سازی سامانه‌های سازمانی",
    organization: "Insight Global",
    categoryId: "enterprise",
    contribution: "team",
    status: "completed",
    sourcePages: [10],
    period: "سپتامبر ۲۰۲۴ تا اکتبر ۲۰۲۴",
    location: "کالیفرنیا، آمریکا",
    serviceIds: ["portal", "support"],
    technologies: ["ERP", "CRM"],
    description:
      "سابقه عضو تیم در هماهنگی اجرای سامانه برنامه‌ریزی منابع سازمان و مدیریت ارتباط با مشتری.",
    details:
      "مسئولیت از تعیین نیاز، محدوده و تحویل‌دادنی‌ها تا هماهنگی سفارشی‌سازی و یکپارچه‌سازی با تیم فنی، برنامه منابع، پایش ریسک، آموزش کاربران و پشتیبانی پس از استقرار را در بر گرفته است.",
    features: [
      "تعیین محدوده، تحویل‌دادنی، زمان و منابع",
      "هماهنگی سفارشی‌سازی و یکپارچه‌سازی فنی",
      "پایش ریسک، آموزش و پشتیبانی پس از استقرار",
    ],
    results: "هماهنگی پیاده‌سازی، استقرار و پشتیبانی سامانه‌های سازمانی.",
  }),
  record({
    id: "softworld-erp",
    title: "سافت‌ورلد؛ اجرای سامانه سازمانی",
    organization: "Softworld, a Kelly Company",
    categoryId: "enterprise",
    contribution: "team",
    status: "completed",
    sourcePages: [10],
    period: "سپتامبر ۲۰۲۴ تا اکتبر ۲۰۲۴",
    location: "تگزاس، آمریکا",
    serviceIds: ["portal", "support"],
    technologies: ["ERP"],
    description:
      "سابقه عضو تیم در هماهنگی تیم‌ها و تأمین‌کنندگان برای اجرای سامانه برنامه‌ریزی منابع سازمان.",
    details:
      "دامنه ثبت‌شده شامل برنامه‌ریزی اجرا، منابع و ریسک، هماهنگی سفارشی‌سازی و یکپارچه‌سازی گردش کار بین بخش‌ها، الزامات امنیت داده و پشتیبانی پس از استقرار بوده است.",
    features: [
      "تعیین محدوده و هماهنگی تیم داخلی و تأمین‌کنندگان",
      "پایش زمان، منابع، ریسک و امنیت داده هنگام استقرار",
      "آموزش و هماهنگی نگهداری، به‌روزرسانی و پشتیبانی",
    ],
    results: "اجرای سامانه سازمانی همراه آموزش، نگهداری و هماهنگی پشتیبانی.",
  }),
  record({
    id: "miad-infrastructure",
    title: "لبنیات میعاد؛ بهبود زیرساخت سامانه‌های سازمانی",
    organization: "Miad Dairy Company",
    categoryId: "infrastructure",
    contribution: "team",
    status: "completed",
    sourcePages: [11],
    period: "دسامبر ۲۰۲۳ تا سپتامبر ۲۰۲۴",
    location: "ایران",
    serviceIds: ["infrastructure"],
    description:
      "سابقه عضو تیم در هماهنگی بهبود زیرساخت فناوری اطلاعات و تغییرات اجرایی.",
    details:
      "عضو تیم، تیم‌های تخصصی و تأمین‌کنندگان را با برنامه اجرا مرتبط کرده و در پایش تحویل‌دادنی‌ها، جلسات پیشرفت و شناسایی و رفع مسائل فنی اجرای زیرساخت مشارکت داشته است.",
    features: [
      "هماهنگی تیم‌های زیرساخت، تأمین‌کنندگان و ذی‌نفعان",
      "پایش زمان، تحویل‌دادنی‌ها و جلسات پیشرفت",
      "کمک به شناسایی و رفع مسائل فنی اجرا",
    ],
    results: "تغییرات زیرساختی، برنامه اجرا، پیگیری تحویل و رفع اشکال.",
  }),
  record({
    id: "cloudnine-services-network",
    title: "کلادناین سرویسز؛ بهینه‌سازی شبکه داخلی",
    organization: "Cloudnine IT Services",
    categoryId: "infrastructure",
    contribution: "team",
    status: "completed",
    sourcePages: [11],
    period: "ژانویه ۲۰۲۴ تا آوریل ۲۰۲۴",
    location: "بریتانیا",
    serviceIds: ["infrastructure", "support"],
    description:
      "سابقه عضو تیم در عملیات شبکه و اجرای پروتکل‌های ارتباطی خدمات داخلی.",
    details:
      "این سابقه شامل اجرای پروتکل‌های جدید ارتباطی، مشارکت در استقرار سخت‌افزار و تجهیزات شبکه و آموزش استفاده امن و مناسب از شبکه به کارکنان بوده است.",
    features: [
      "عملیات شبکه و اجرای پروتکل ارتباطی جدید",
      "کمک به استقرار سخت‌افزار و تجهیزات شبکه",
      "آموزش امنیت و استفاده مناسب از شبکه",
    ],
    results: "تغییرات پروتکل و تجهیزات شبکه همراه آموزش استفاده امن.",
  }),
  record({
    id: "elite-crescent-capital",
    title: "الیت کرسنت کپیتال؛ بستر تحلیل بازار مالی",
    organization: "Elite Crescent Capital",
    categoryId: "enterprise",
    contribution: "team",
    status: "completed",
    sourcePages: [12],
    period: "ژانویه ۲۰۲۳ تا آوریل ۲۰۲۴",
    location: "لندن، بریتانیا",
    serviceIds: ["website", "backend"],
    description:
      "سابقه عضو تیم در هماهنگی توسعه رابط و خدمات بک‌اند بستر تحلیل بازار مالی.",
    details:
      "مسئولیت شامل برنامه‌ریزی اجرا، هماهنگی توسعه فرانت‌اند و خدمات بک‌اند، کنترل کیفیت تحویل‌دادنی‌ها در برابر نیاز مشتری و مستندسازی و گزارش پروژه بوده است.",
    features: [
      "هماهنگی توسعه فرانت‌اند و خدمات بک‌اند",
      "پایش اجرا و کیفیت در برابر نیاز مشتری",
      "مستندسازی، گزارش و جلسات پیشرفت",
    ],
    results: "هماهنگی تحویل فرانت‌اند و بک‌اند و مستندات پروژه.",
  }),
  record({
    id: "french-technology-2023",
    title: "فِرنچ تکنولوژی؛ هماهنگی اجرای راهکار فناوری",
    organization: "French Technology Podgorica",
    categoryId: "delivery",
    contribution: "team",
    status: "completed",
    sourcePages: [12],
    period: "ژوئیه ۲۰۲۳ تا دسامبر ۲۰۲۳",
    location: "فرانسه، مطابق رزومه",
    serviceIds: ["quality", "support"],
    description:
      "سابقه عضو تیم در هماهنگی مراحل اجرا، منابع و ارتباط تیم‌های فناوری اطلاعات.",
    details:
      "دامنه ثبت‌شده بر برنامه اجرا، زمان‌بندی و هماهنگی منابع، جلسات وضعیت، پیگیری اقدامات و مستندسازی پیشرفت متمرکز بوده است. محل فعالیت همان مقدار درج‌شده در رزومه است.",
    features: [
      "هماهنگی مراحل اجرا، زمان و منابع",
      "جلسات وضعیت و پیگیری اقدامات تیم",
      "پشتیبانی برنامه اجرا و مستندسازی",
    ],
    results: "برنامه پیاده‌سازی، مستندات اجرا و هماهنگی تیم پروژه.",
  }),
  record({
    id: "cloudnine-network-servers",
    title: "کلادناین؛ پایداری شبکه و عملیات سرور",
    organization: "Cloudnine IT",
    categoryId: "infrastructure",
    contribution: "team",
    status: "completed",
    sourcePages: [13],
    period: "ژانویه ۲۰۲۳ تا ژوئن ۲۰۲۳",
    location: "استرالیا",
    serviceIds: ["infrastructure"],
    description: "سابقه عضو تیم در نگهداری شبکه و سرور، امنیت و تداوم خدمات.",
    details:
      "فعالیت ثبت‌شده، عملیات شبکه و سرور، اجرای پروتکل‌های امنیتی، به‌روزرسانی تجهیزات و همکاری در رفع مسائل پیچیده شبکه را پوشش می‌دهد.",
    features: [
      "عملیات شبکه و پایداری سرویس‌های سرور",
      "اجرای پروتکل امنیتی و به‌روزرسانی تجهیزات",
      "پشتیبانی و رفع مسائل پیچیده شبکه",
    ],
    results: "نگهداری شبکه و سرور، تغییرات امنیتی و پشتیبانی فنی.",
  }),
  record({
    id: "mcm-assessment-2023",
    title: "ام‌سی‌ام؛ ارزیابی سیستم و برنامه‌ریزی راهکار",
    organization: "MCM WORLDWIDE",
    categoryId: "infrastructure",
    contribution: "team",
    status: "completed",
    sourcePages: [13],
    period: "ژانویه ۲۰۲۳ تا ژوئن ۲۰۲۳",
    location: "آلمان",
    serviceIds: ["infrastructure", "backend"],
    description:
      "سابقه عضو تیم در ارزیابی سامانه‌های موجود و پیشنهاد راهکار فناوری اطلاعات.",
    details:
      "این سابقه مشاوره شامل ارزیابی سیستم، توصیه بهبود متناسب با اهداف سازمان، همکاری در راهبرد و برنامه اجرا و هماهنگی پیاده‌سازی راهکارهای جدید بوده است.",
    features: [
      "ارزیابی سامانه و توصیه‌های بهبود",
      "همکاری در راهبرد فناوری و برنامه اجرا",
      "هماهنگی پیاده‌سازی راهکار جدید",
    ],
    results: "ارزیابی فنی، توصیه بهبود و برنامه پیاده‌سازی راهکار.",
  }),
  record({
    id: "french-technology-2022",
    title: "فِرنچ تکنولوژی؛ اجرای فناوری در تیم‌های توزیع‌شده",
    organization: "French Technology Podgorica",
    categoryId: "delivery",
    contribution: "team",
    status: "completed",
    sourcePages: [14],
    period: "ژوئیه ۲۰۲۲ تا دسامبر ۲۰۲۲",
    location: "فرانسه، مطابق رزومه",
    serviceIds: ["quality", "support"],
    description:
      "سابقه عضو تیم در هماهنگی اجرای فناوری اطلاعات میان تیم‌های توزیع‌شده.",
    details:
      "مسئولیت شامل هماهنگی مراحل اجرا، برنامه کنترل ریسک، پایش زمان و منابع و برگزاری کارگاه و آموزش برای اعضای تیم بوده است.",
    features: [
      "هماهنگی تیم‌های توزیع‌شده و مراحل اجرا",
      "برنامه کنترل ریسک و پایش زمان و منابع",
      "کارگاه و آموزش اعضای تیم",
    ],
    results: "هماهنگی اجرای توزیع‌شده، برنامه کنترل ریسک و آموزش تیم.",
  }),
  record({
    id: "mcm-cloud-2022",
    title: "ام‌سی‌ام؛ زیرساخت خدمات ابری",
    organization: "MCM WORLDWIDE",
    categoryId: "infrastructure",
    contribution: "team",
    status: "completed",
    sourcePages: [14],
    period: "ژانویه ۲۰۲۲ تا ژوئن ۲۰۲۲",
    location: "آلمان",
    serviceIds: ["infrastructure", "support"],
    technologies: ["Google Cloud Platform"],
    description:
      "سابقه عضو تیم در پیکربندی و نگهداری سرورهای گوگل کلاد برای خدمات آنلاین.",
    details:
      "مسئولیت‌های عملیاتی شامل پایش عملکرد، بهینه‌سازی منابع، پشتیبانی فنی و رفع اشکال زیرساخت ابری بوده است.",
    features: [
      "پیکربندی و عملیات سرورهای گوگل کلاد",
      "پایش و بهینه‌سازی عملکرد خدمات ابری",
      "پشتیبانی و رفع اشکال زیرساخت ابری",
    ],
    results: "محیط سرور ابری پیکربندی و نگهداری‌شده همراه پایش و پشتیبانی.",
  }),
  record({
    id: "feed-the-beast-operations",
    title: "فید دِ بیست؛ عملیات و اجرای سامانه فناوری",
    organization: "Feed The Beast Ltd",
    categoryId: "infrastructure",
    contribution: "team",
    status: "completed",
    sourcePages: [15],
    period: "ژانویه ۲۰۲۲ تا ژوئن ۲۰۲۲",
    location: "لس‌آنجلس، کالیفرنیا، آمریکا",
    serviceIds: ["infrastructure", "support"],
    description:
      "سابقه عضو تیم در عملیات روزمره خدمات و هماهنگی پیاده‌سازی سامانه جدید.",
    details:
      "دامنه کار شامل پشتیبانی تیم فنی، پایش تداوم خدمت و رسیدگی به مسائل پیچیده عملیاتی و پشتیبانی در کنار هماهنگی استقرار سیستم جدید بوده است.",
    features: [
      "عملیات روزمره خدمات و سیستم‌ها",
      "هماهنگی پیاده‌سازی سامانه جدید با تیم فناوری",
      "پشتیبانی تیم و رفع مسائل پیچیده فناوری اطلاعات",
    ],
    results:
      "عملیات و پشتیبانی خدمات فناوری در کنار هماهنگی اجرای سامانه جدید.",
  }),
  record({
    id: "atreus-delivery-2021",
    title: "اتریوس گلوبال؛ هماهنگی تحویل راهکار سازمانی",
    organization: "Atreus Global - SAP Partner Company",
    categoryId: "enterprise",
    contribution: "team",
    status: "completed",
    sourcePages: [15],
    period: "ژوئیه ۲۰۲۱ تا دسامبر ۲۰۲۱",
    location: "آمریکا",
    serviceIds: ["portal", "quality"],
    description:
      "سابقه عضو تیم در برنامه اجرا و هماهنگی تیم‌ها و ذی‌نفعان راهکار سازمانی.",
    details:
      "مسئولیت‌های ثبت‌شده شامل برنامه زمان و منابع، هماهنگی متخصصان، پایش کیفیت اجرا و تهیه گزارش مدیریت و پیشرفت بوده است.",
    features: [
      "برنامه اجرا و زمان‌بندی پیاده‌سازی",
      "هماهنگی تیم تخصصی و ذی‌نفعان",
      "پایش منابع، کیفیت و گزارش پیشرفت",
    ],
    results: "برنامه اجرا، هماهنگی تحویل و گزارش پیشرفت پروژه.",
  }),
  record({
    id: "feed-the-beast-email-backup",
    title: "فید دِ بیست؛ مهاجرت ایمیل و پشتیبان‌گیری",
    organization: "Feed The Beast Ltd",
    categoryId: "infrastructure",
    contribution: "team",
    status: "completed",
    sourcePages: [16],
    period: "ژانویه ۲۰۲۱ تا ژوئن ۲۰۲۱",
    location: "آمریکا",
    serviceIds: ["infrastructure", "support"],
    description:
      "سابقه عضو تیم در مهاجرت ایمیل سازمانی و راه‌اندازی پشتیبان‌گیری خودکار.",
    details:
      "علاوه بر مهاجرت و پشتیبان‌گیری، مسئولیت پشتیبانی شبکه و سرور، هماهنگی گذار، آموزش کارکنان و حل مسائل فنی در زمان مهاجرت ثبت شده است.",
    features: [
      "هماهنگی مهاجرت ایمیل سازمانی",
      "راه‌اندازی سامانه پشتیبان‌گیری خودکار",
      "پشتیبانی شبکه و سرور و آموزش سامانه جدید",
    ],
    results: "تحویل مهاجرت ایمیل و پشتیبان‌گیری خودکار همراه پشتیبانی عملیاتی.",
  }),
  record({
    id: "atreus-sap-2020",
    title: "اتریوس گلوبال؛ پیاده‌سازی راهکار سپ",
    organization: "Atreus Global - SAP Partner Company",
    categoryId: "enterprise",
    contribution: "team",
    status: "completed",
    sourcePages: [16],
    period: "ژوئیه ۲۰۲۰ تا دسامبر ۲۰۲۰",
    location: "آمریکا",
    serviceIds: ["portal", "support"],
    technologies: ["SAP"],
    description:
      "سابقه عضو تیم در هماهنگی پیاده‌سازی و سفارشی‌سازی راهکار سازمانی سپ.",
    details:
      "عضو تیم بین مشاوران سپ و تیم مشتری هماهنگی ایجاد کرده و در پیکربندی و سفارشی‌سازی و پیگیری پشتیبانی و مسائل کاربران پس از راه‌اندازی مشارکت داشته است.",
    features: [
      "هماهنگی مشاوران سپ و تیم مشتری",
      "کمک به پیکربندی و سفارشی‌سازی سامانه",
      "هماهنگی پشتیبانی پس از اجرا و پیگیری مسائل کاربران",
    ],
    results: "هماهنگی پیاده‌سازی و سفارشی‌سازی سپ و پشتیبانی پس از راه‌اندازی.",
  }),
  record({
    id: "mums-in-tech-linux",
    title: "مامز این تک؛ نگهداری و امنیت سرور لینوکس",
    organization: "Mums in Tech",
    categoryId: "infrastructure",
    contribution: "team",
    status: "completed",
    sourcePages: [17],
    period: "ژانویه ۲۰۲۰ تا ژوئن ۲۰۲۰",
    location: "کانادا",
    serviceIds: ["infrastructure", "support"],
    technologies: ["Linux"],
    description: "سابقه عضو تیم در مدیریت سرور لینوکس و امنیت محیط توسعه.",
    details:
      "هدف فعالیت ثبت‌شده، پایداری محیط توسعه و حفاظت داده بوده و عملیات سرور، پایش عملکرد، به‌روزرسانی، مدیریت وصله، تغییرات امنیتی و پشتیبانی تیم توسعه را پوشش داده است.",
    features: [
      "عملیات سرور لینوکس و پایش عملکرد",
      "تغییرات امنیتی، به‌روزرسانی و مدیریت وصله",
      "پشتیبانی زیرساخت سرور تیم‌های توسعه",
    ],
    results: "نگهداری سرور لینوکس، مدیریت وصله و پشتیبانی تیم توسعه.",
  }),
  record({
    id: "smarttech-assessment",
    title: "اسمارت‌تک؛ ارزیابی سیستم و بهبود زیرساخت",
    organization: "SmartTech Sys",
    categoryId: "infrastructure",
    contribution: "team",
    status: "completed",
    sourcePages: [17],
    period: "ژوئیه ۲۰۱۹ تا دسامبر ۲۰۱۹",
    location: "انگلستان، بریتانیا",
    serviceIds: ["infrastructure", "support"],
    description:
      "سابقه عضو تیم در ارزیابی نیاز فناوری کسب‌وکار و بهبود زیرساخت.",
    details:
      "مشاوره ثبت‌شده برای کسب‌وکارهای کوچک و متوسط شامل ممیزی فنی، توصیه اجرا، کمک به راه‌اندازی و بهبود خدمات و پشتیبانی فناوری اطلاعات مشتری بوده است.",
    features: [
      "ارزیابی زیرساخت و ممیزی فناوری اطلاعات",
      "توصیه بهبود و کمک به راه‌اندازی خدمات",
      "پشتیبانی فنی مشتری و رفع مسائل عملیاتی",
    ],
    results: "ارزیابی زیرساخت، توصیه بهبود، کمک به راه‌اندازی و پشتیبانی.",
  }),
];

// Prioritize completed company projects with real website captures; all other records retain their detail routes.
export const featuredProjectIds = ["kth", "lalezar", "niva-safe"] as const;
