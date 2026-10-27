import { BrandLogo } from "@/components/layout/brand-logo";
import { SiteLink as Link } from "@/components/ui/site-link";

export default function NotFound() {
  return (
    <main className="not-found" id="main-content">
      <BrandLogo href="/" />
      <div>
        <span className="eyebrow">صفحه پیدا نشد</span>
        <h1>این نشانی به صفحه‌ای نمی‌رسد.</h1>
        <p>می‌توانید از صفحه اصلی، مسیر موردنظرتان را پیدا کنید.</p>
        <Link className="button button--primary" href="/">
          بازگشت به صفحه اصلی
        </Link>
      </div>
    </main>
  );
}
