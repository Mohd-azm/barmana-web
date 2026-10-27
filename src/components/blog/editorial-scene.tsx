import { OptimizedImage } from "@/components/ui/optimized-image";
import { BrandMark } from "@/components/layout/brand-logo";
export function EditorialScene() {
  return (
    <figure
      className="editorial-scene"
      aria-label="تصویرسازی مفهومی لپ‌تاپ با چیدمان مقاله‌های فناوری در یک محیط کاری"
    >
      <OptimizedImage
        className="editorial-scene__background"
        src="/images/workspace-concept-960.webp"
        width={1600}
        height={900}
        alt=""
        fill
        priority
      />
      <div className="editorial-laptop" aria-hidden="true">
        <div className="editorial-laptop__screen">
          <div className="editorial-laptop__bar">
            <BrandMark />
            <span>دانش، تجربه و راهکارهای کاربردی</span>
            <i />
            <i />
          </div>
          <div className="editorial-laptop__heading">
            از ایده تا تجربه دیجیتال
          </div>
          <div className="editorial-laptop__grid">
            {[
              { image: "analytics", title: "توسعه نرم‌افزار" },
              { image: "commerce", title: "طراحی تجربه کاربری" },
              { image: "booking", title: "فناوری و کسب‌وکار" },
            ].map((item) => (
              <div key={item.image} className="editorial-preview">
                <OptimizedImage
                  src={`/images/capability-${item.image}.webp`}
                  alt=""
                  width={820}
                  height={530}
                />
                <strong>{item.title}</strong>
                <span />
                <span />
                <span />
              </div>
            ))}
          </div>
        </div>
        <div className="editorial-laptop__base" />
      </div>
      <figcaption>تصویرسازی مفهومی؛ محتوای منتشرشده وبلاگ نیست.</figcaption>
    </figure>
  );
}
