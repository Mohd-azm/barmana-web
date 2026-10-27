import {
  BarChart3,
  Bell,
  ChevronDown,
  CreditCard,
  Home,
  LayoutDashboard,
  LifeBuoy,
  Search,
  Settings,
  ShoppingBag,
  UsersRound,
} from "lucide-react";
import { BrandMark } from "@/components/layout/brand-logo";

export function LineChart({
  id = "hero-chart",
  dark = false,
}: {
  id?: string;
  dark?: boolean;
}) {
  return (
    <svg
      className={`line-chart ${dark ? "line-chart--dark" : ""}`}
      viewBox="0 0 500 170"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={id}
          x1="250"
          y1="15"
          x2="250"
          y2="170"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="currentColor" stopOpacity=".24" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[30, 70, 110, 150].map((y) => (
        <path key={y} d={`M12 ${y}H490`} className="chart-grid" />
      ))}
      <path
        d="M12 139C33 148 39 110 61 113S87 151 110 124S133 56 158 65S190 133 217 116S245 57 272 73S301 110 323 89S345 109 365 82S395 32 416 46S446 84 465 34S481 27 490 15V170H12Z"
        fill={`url(#${id})`}
      />
      <path
        d="M12 139C33 148 39 110 61 113S87 151 110 124S133 56 158 65S190 133 217 116S245 57 272 73S301 110 323 89S345 109 365 82S395 32 416 46S446 84 465 34S481 27 490 15"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle
        cx="272"
        cy="73"
        r="5"
        fill="currentColor"
        stroke="white"
        strokeWidth="3"
      />
    </svg>
  );
}

export function MiniBars() {
  return (
    <div className="mini-bars" aria-hidden="true">
      {[28, 42, 36, 58, 46, 70, 62, 84, 70, 96, 82, 110].map(
        (height, index) => (
          <span key={index} style={{ height: `${height}%` }} />
        ),
      )}
    </div>
  );
}

function Dashboard() {
  return (
    <div className="dashboard" dir="rtl">
      <aside className="dashboard__sidebar">
        <div className="dashboard__brand">
          <BrandMark className="dashboard__brand-mark" />
          بارمانا
        </div>
        {[
          { Icon: LayoutDashboard, label: "پیشخوان" },
          { Icon: ShoppingBag, label: "سفارش‌ها" },
          { Icon: UsersRound, label: "مشتریان" },
          { Icon: BarChart3, label: "گزارش‌ها" },
          { Icon: Settings, label: "تنظیمات" },
        ].map(({ Icon, label }, index) => (
          <span className={index === 0 ? "selected" : ""} key={label}>
            <Icon size={13} />
            {label}
          </span>
        ))}
        <div className="dashboard__support">
          <LifeBuoy size={23} />
          <span>همراه کسب‌وکار شما</span>
        </div>
      </aside>
      <div className="dashboard__content">
        <div className="dashboard__toolbar">
          <span>
            <Home size={12} />
            پیشخوان کسب‌وکار
          </span>
          <div>
            <Search size={12} />
            <Bell size={12} />
            <span className="dashboard__avatar">ک</span>
          </div>
        </div>
        <div className="dashboard__heading">
          <div>
            <strong>سلام، روزتان بخیر!</strong>
            <small>نمای کلی کسب‌وکار شما</small>
          </div>
          <span>
            این ماه <ChevronDown size={10} />
          </span>
        </div>
        <div className="dashboard__stats">
          {[
            { label: "مجموع سفارش‌ها", value: "۲۳۸", Icon: ShoppingBag },
            { label: "مشتریان فعال", value: "۱٬۲۴۳", Icon: UsersRound },
            { label: "رشد فروش", value: "۲۴٫۵٪", Icon: CreditCard },
          ].map(({ label, value, Icon }) => (
            <div key={label}>
              <span className="dashboard__stat-icon">
                <Icon size={16} />
              </span>
              <strong>{value}</strong>
              <small>{label}</small>
              <span className="dashboard__trend">روند رو به رشد</span>
            </div>
          ))}
        </div>
        <div className="dashboard__chart">
          <div>
            <strong>گزارش عملکرد</strong>
            <span>
              <i />
              روند فروش
            </span>
          </div>
          <LineChart />
          <div className="dashboard__months">
            <span>فروردین</span>
            <span>اردیبهشت</span>
            <span>خرداد</span>
            <span>تیر</span>
            <span>مرداد</span>
            <span>شهریور</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HeroIllustration() {
  return (
    <figure
      className="hero-devices"
      role="img"
      aria-label="تصویرسازی مفهومی لپ‌تاپ و موبایل با داشبورد فارسی؛ داده‌های روی نمایشگر نمایشی هستند."
    >
      <div aria-hidden="true" className="hero-devices__scene">
        <div className="device-orbit device-orbit--one" />
        <div className="device-orbit device-orbit--two" />
        <div className="ambient-plant">
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <b />
        </div>
        <div className="laptop">
          <div className="laptop__lid">
            <div className="laptop__camera" />
            <Dashboard />
          </div>
          <div className="laptop__base">
            <div className="laptop__notch" />
          </div>
          <div className="laptop__shadow" />
        </div>
        <div className="phone">
          <div className="phone__camera" />
          <div className="phone__screen">
            <span className="phone__brand">
              <BrandMark />
              بارمانا
            </span>
            <strong>همیشه یک گام جلوتر</strong>
            <div className="phone__ring">
              <span>
                ۹۲٪<small>رشد عملکرد</small>
              </span>
            </div>
            <div className="phone__legend">
              <i />
              مسیر پیشرفت شما
            </div>
            <div className="phone__sparkline">
              <LineChart id="phone-chart" />
            </div>
            <div className="phone__nav">
              <Home size={12} />
              <BarChart3 size={12} />
              <UsersRound size={12} />
            </div>
          </div>
        </div>
        <div className="floating-chart">
          <span className="floating-chart__icon">
            <BarChart3 size={16} />
          </span>
          <strong>آینده کسب‌وکار شما</strong>
          <span>با راهکارهای بارمانا</span>
          <div className="floating-chart__bars">
            <i />
            <i />
            <i />
            <i />
          </div>
          <small>یک قدم نزدیک‌تر به رشد</small>
        </div>
        <div className="device-spark device-spark--one" />
        <div className="device-spark device-spark--two" />
        <div className="device-spark device-spark--three" />
      </div>
      <figcaption>تصویرسازی مفهومی از یک تجربه دیجیتال</figcaption>
    </figure>
  );
}
