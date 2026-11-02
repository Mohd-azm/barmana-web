export const projectTypeIds = [
  "corporate",
  "ecommerce",
  "service-website",
  "personal",
  "web-system",
  "custom-software",
  "mobile-app",
  "digital-menu",
] as const;
export type ProjectTypeId = (typeof projectTypeIds)[number];
export type DevelopmentMethod = "wordpress" | "custom" | "advisory";
export type Complexity = "simple" | "medium" | "advanced" | "enterprise";
export interface PriceRange {
  minimum: number;
  maximum: number;
}
export interface PricingFeature {
  id: string;
  title: string;
  description: string;
  requires?: readonly string[];
}
export interface ProjectType {
  id: ProjectTypeId;
  title: string;
  description: string;
  serviceId: string;
  methods: readonly DevelopmentMethod[];
  features: readonly string[];
}

export const developmentMethods = [
  {
    id: "wordpress",
    title: "وردپرس",
    description: "بستر مدیریت محتوا؛ مناسب نیازهایی که با امکانات آن سازگارند.",
  },
  {
    id: "custom",
    title: "کدنویسی اختصاصی",
    description: "راهکار متناسب با فرآیند و الزامات پروژه.",
  },
  {
    id: "advisory",
    title: "نیازمند مشاوره فنی",
    description: "انتخاب روش پس از بررسی نیازها.",
  },
] as const;
export const complexities = [
  { id: "simple", title: "ساده", description: "محدوده روشن و گردش کار محدود" },
  {
    id: "medium",
    title: "متوسط",
    description: "چند جریان کاری و ارتباط میان بخش‌ها",
  },
  {
    id: "advanced",
    title: "پیشرفته",
    description: "منطق اختصاصی و یکپارچه‌سازی‌های بیشتر",
  },
  {
    id: "enterprise",
    title: "سازمانی یا نیازمند تحلیل اختصاصی",
    description: "برآورد پس از تحلیل و جلسه تخصصی",
  },
] as const;
export const pricingFeatures: readonly PricingFeature[] = [
  {
    id: "ux",
    title: "طراحی تجربه و رابط کاربری اختصاصی",
    description: "طراحی متناسب با هویت و مسیر استفاده کاربران",
  },
  {
    id: "admin",
    title: "پنل مدیریت",
    description: "مدیریت داده و محتوای مورد توافق",
  },
  {
    id: "commerce",
    title: "فروشگاه اینترنتی یا ثبت سفارش",
    description: "گردش محصول و سفارش؛ مستقل از پرداخت",
  },
  {
    id: "payments",
    title: "درگاه پرداخت",
    description: "نیازمند گردش سفارش و تأیید سرویس پرداخت",
    requires: ["commerce"],
  },
  {
    id: "accounts",
    title: "ثبت‌نام و ورود کاربران",
    description: "حساب کاربری و ورود امن",
  },
  {
    id: "roles",
    title: "نقش‌ها و سطح دسترسی",
    description: "نیازمند حساب کاربری",
    requires: ["accounts"],
  },
  {
    id: "multilingual",
    title: "چندزبانه بودن",
    description: "تعداد زبان و تأمین ترجمه نیازمند توافق است",
  },
  {
    id: "search",
    title: "جست‌وجو و فیلتر پیشرفته",
    description: "یافتن اطلاعات بر اساس چند معیار",
  },
  {
    id: "dashboard",
    title: "داشبورد و گزارش‌گیری",
    description: "نمایش شاخص‌ها و گزارش‌های مورد نیاز",
  },
  {
    id: "api",
    title: "اتصال به سرویس‌های خارجی",
    description: "وابسته به دسترسی و قرارداد سرویس مقصد",
  },
  {
    id: "booking",
    title: "رزرو یا نوبت‌دهی",
    description: "قواعد ظرفیت و زمان‌بندی نیازمند بررسی است",
  },
  {
    id: "notifications",
    title: "اعلان و اطلاع‌رسانی",
    description: "هزینه سرویس پیامک یا پیام‌رسان جداگانه است",
  },
  {
    id: "media",
    title: "مدیریت فایل و رسانه",
    description: "نوع فایل و محدودیت حجم در نیازسنجی تعیین می‌شود",
  },
  {
    id: "ai",
    title: "قابلیت‌های هوش مصنوعی",
    description: "نوع مدل، داده و هزینه استفاده نیازمند بررسی است",
  },
  {
    id: "chatbot",
    title: "اتصال به چت‌بات هوشمند",
    description: "منابع پاسخ و حدود دسترسی باید مشخص شوند",
    requires: ["ai"],
  },
  {
    id: "ai-analysis",
    title: "تحلیل داده با هوش مصنوعی",
    description: "وابسته به کیفیت و دسترسی داده",
    requires: ["ai"],
  },
  {
    id: "seo",
    title: "بهینه‌سازی اولیه سئو",
    description: "ساختار فنی و محتوایی اولیه؛ بدون تضمین رتبه",
  },
  {
    id: "support",
    title: "پشتیبانی و نگهداری",
    description: "دامنه، مدت و هزینه دوره‌ای در قرارداد تعیین می‌شود",
  },
  {
    id: "menu-categories",
    title: "دسته‌بندی آیتم‌های منو",
    description: "ساختار متناسب با منوی مجموعه",
  },
  {
    id: "menu-prices",
    title: "نمایش نام و قیمت آیتم‌ها",
    description: "واحد و شیوه نمایش قیمت با توافق",
  },
  {
    id: "menu-images",
    title: "تصویر و توضیح محصولات",
    description: "تصاویر و متن باید از طرف مجموعه تأمین شوند",
  },
  {
    id: "qr",
    title: "دسترسی با کد کیوآر",
    description: "هدایت مشتری به نشانی منوی آنلاین",
  },
  {
    id: "responsive",
    title: "نمایش مناسب روی موبایل",
    description: "چیدمان منو متناسب با اندازه صفحه",
  },
  {
    id: "menu-editing",
    title: "ویرایش قیمت و موجودی",
    description: "سطح دسترسی و شیوه مدیریت نیازمند توافق است",
    requires: ["admin"],
  },
  {
    id: "loyalty",
    title: "باشگاه مشتریان",
    description: "قواعد عضویت و امتیازدهی نیازمند تحلیل است",
    requires: ["accounts"],
  },
  {
    id: "domain",
    title: "دامنه اختصاصی",
    description: "هزینه ثبت و تمدید دامنه جداگانه بررسی می‌شود",
  },
];
const webFeatures = [
  "ux",
  "admin",
  "accounts",
  "roles",
  "multilingual",
  "search",
  "dashboard",
  "api",
  "booking",
  "notifications",
  "media",
  "ai",
  "chatbot",
  "ai-analysis",
  "seo",
  "support",
];
export const projectTypes: readonly ProjectType[] = [
  {
    id: "corporate",
    title: "وب‌سایت شرکتی",
    description: "معرفی مجموعه و خدمات",
    serviceId: "website",
    methods: ["wordpress", "custom", "advisory"],
    features: webFeatures,
  },
  {
    id: "ecommerce",
    title: "وب‌سایت فروشگاهی",
    description: "محصول، سفارش و تجربه خرید",
    serviceId: "website",
    methods: ["wordpress", "custom", "advisory"],
    features: [...webFeatures, "commerce", "payments"],
  },
  {
    id: "service-website",
    title: "وب‌سایت خدماتی",
    description: "معرفی خدمت و دریافت درخواست",
    serviceId: "website",
    methods: ["wordpress", "custom", "advisory"],
    features: [...webFeatures, "commerce", "payments"],
  },
  {
    id: "personal",
    title: "وب‌سایت شخصی",
    description: "معرفی حرفه‌ای و انتشار محتوا",
    serviceId: "website",
    methods: ["wordpress", "custom", "advisory"],
    features: ["ux", "admin", "multilingual", "media", "seo", "support"],
  },
  {
    id: "web-system",
    title: "سامانه تحت وب",
    description: "گردش کار و نقش‌های کاربران",
    serviceId: "portal",
    methods: ["custom", "advisory"],
    features: [...webFeatures, "commerce", "payments"],
  },
  {
    id: "custom-software",
    title: "نرم‌افزار اختصاصی",
    description: "راهکار برای فرآیندهای ویژه",
    serviceId: "website",
    methods: ["custom", "advisory"],
    features: [...webFeatures, "commerce", "payments"],
  },
  {
    id: "mobile-app",
    title: "اپلیکیشن موبایل",
    description: "دامنه اجرا و بستر انتشار پس از بررسی",
    serviceId: "website",
    methods: ["custom", "advisory"],
    features: [
      "ux",
      "admin",
      "accounts",
      "roles",
      "commerce",
      "payments",
      "multilingual",
      "search",
      "dashboard",
      "api",
      "booking",
      "notifications",
      "media",
      "ai",
      "chatbot",
      "ai-analysis",
      "support",
    ],
  },
  {
    id: "digital-menu",
    title: "منوی دیجیتال کافه و رستوران",
    description: "منوی آنلاین با دسترسی از طریق کد کیوآر",
    serviceId: "digital-menu",
    methods: ["wordpress", "custom", "advisory"],
    features: [
      "menu-categories",
      "menu-prices",
      "menu-images",
      "qr",
      "responsive",
      "menu-editing",
      "admin",
      "multilingual",
      "commerce",
      "payments",
      "booking",
      "loyalty",
      "accounts",
      "domain",
      "ai",
      "chatbot",
      "support",
    ],
  },
];
export interface TariffConfiguration {
  version: string;
  validFrom: string;
  validUntil: string | null;
  base: Partial<Record<ProjectTypeId, PriceRange | null>>;
  startingFrom: Partial<Record<ProjectTypeId, number>>;
  features: Readonly<Record<string, PriceRange | null>>;
  methods: Partial<Record<DevelopmentMethod, PriceRange | null>>;
  complexityMultipliers: Record<Complexity, number | null>;
  includedFeatures: Partial<Record<ProjectTypeId, readonly string[]>>;
  recurring: readonly {
    id: string;
    title: string;
    range: PriceRange | null;
    period: "monthly" | "yearly";
    featureId?: string;
  }[];
}
/** No approved complete ranges exist. The sales brief approves only this starting amount. */
export const pricingTariffs: TariffConfiguration = {
  version: "sales-2026-11-02",
  validFrom: "2026-11-02",
  validUntil: null,
  base: {},
  startingFrom: { "digital-menu": 5_000_000 },
  features: {},
  methods: {},
  complexityMultipliers: {
    simple: null,
    medium: null,
    advanced: null,
    enterprise: null,
  },
  includedFeatures: {},
  recurring: [
    {
      id: "hosting",
      title: "میزبانی و زیرساخت",
      range: null,
      period: "yearly",
    },
    {
      id: "domain",
      title: "ثبت و تمدید دامنه",
      range: null,
      period: "yearly",
      featureId: "domain",
    },
    {
      id: "support",
      title: "پشتیبانی و نگهداری",
      range: null,
      period: "monthly",
      featureId: "support",
    },
  ],
};
export const pricingConditions = {
  disclaimer:
    "این برآورد، پیشنهاد قیمت قطعی یا قرارداد نیست؛ قیمت نهایی پس از نیازسنجی و توافق بر محدوده کار تعیین می‌شود.",
  exclusions: [
    "محتوا، عکاسی و ترجمه مگر با توافق جداگانه",
    "تعرفه خدمات شخص ثالث، درگاه، پیامک و مدل‌های هوش مصنوعی",
    "ثبت و تمدید دامنه، میزبانی و نگهداری مگر با توافق مشخص",
    "مالیات و هزینه‌های قانونی در صورت شمول و طبق قرارداد",
  ],
  tariffSource:
    "قیمت شروع منوی دیجیتال به اعلام تیم فروش در ۲ نوامبر ۲۰۲۶؛ تعرفه سایر گزینه‌ها هنوز تعیین نشده است.",
};
