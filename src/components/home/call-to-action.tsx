import { OptimizedImage as Image } from "@/components/ui/optimized-image";
import { ContactButton } from "@/components/providers/site-interactions";

export function CallToAction() {
  return (
    <section className="call-to-action container" aria-labelledby="cta-title">
      <Image
        src="/images/mountain-horizon.webp"
        alt=""
        fill
        width={1600}
        height={530}
        sizes="(max-width: 1279px) 100vw, 1280px"
        className="call-to-action__image"
      />
      <div className="call-to-action__content">
        <span>آماده شروع یک پروژه جدید هستید؟</span>
        <h2 id="cta-title">بیایید آینده دیجیتال کسب‌وکار شما را بسازیم.</h2>
        <p>
          برای نرم‌افزار اختصاصی، هوش مصنوعی و راهکارهای سازمانی، از نیاز شما
          شروع می‌کنیم.
        </p>
      </div>
      <div className="call-to-action__buttons">
        <ContactButton />
        <ContactButton mode="consultation" variant="secondary" withIcon />
      </div>
    </section>
  );
}
