import { Icon } from "@/components/ui/icon";
import { type IconName } from "@/content/site";
import { companyStatistics } from "@/content/company-profile";

export function StatCard({
  value,
  title,
  description,
  icon,
}: {
  value: string;
  title: string;
  description: string;
  icon: IconName;
}) {
  return (
    <article className="stat-card">
      <span className="stat-card__icon">
        <Icon name={icon} size={32} />
      </span>
      <div>
        <strong>{value}</strong>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </article>
  );
}

export function CompanyStats() {
  const number = new Intl.NumberFormat("fa-IR");
  const stats = companyStatistics;
  return (
    <section
      className="company-stats container"
      aria-label="پروژه‌ها و سوابق ثبت‌شده در رزومه بارمانا"
    >
      <StatCard
        icon="folder"
        value={number.format(stats.profileTotal)}
        title="مورد ثبت‌شده در رزومه"
        description="پروژه‌های شرکت و سوابق اعضای تیم"
      />
      <StatCard
        icon="sparkles"
        value={number.format(stats.active)}
        title="پروژه در حال توسعه"
        description="پروژه‌های فعال بارمانا در رزومه"
      />
      <StatCard
        icon="headphones"
        value={number.format(stats.directCompleted)}
        title="پروژه تکمیل‌شده بارمانا"
        description="دامنه مشارکت در جزئیات هر پروژه"
      />
      <StatCard
        icon="zap"
        value={number.format(stats.teamEngagements)}
        title="سابقه اجرایی اعضای تیم"
        description="سوابق پیشین؛ قرارداد مستقیم شرکت نیستند"
      />
      <p className="company-stats__note">
        {companyStatistics.explanation} جمع‌بندی رزومه:{" "}
        {number.format(stats.domestic)} مورد داخلی،{" "}
        {number.format(stats.international)} مورد بین‌المللی و{" "}
        {number.format(stats.completed)} مورد تکمیل‌شده با احتساب سوابق تیم.
      </p>
    </section>
  );
}
