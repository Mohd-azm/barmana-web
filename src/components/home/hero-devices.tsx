import { OptimizedImage as Image } from "@/components/ui/optimized-image";

export function HeroDevices() {
  return (
    <figure className="hero-devices">
      <Image
        className="hero-devices__image"
        src="/images/hero-devices-700.webp"
        srcSet="/images/hero-devices-350.webp 350w, /images/hero-devices-700.webp 700w, /images/hero-devices-1050.webp 1050w, /images/hero-devices-1400.webp 1400w"
        width={1400}
        height={940}
        alt="تصویرسازی مفهومی لپ‌تاپ و موبایل با داشبورد فارسی؛ داده‌های نمایشگر نمایشی هستند."
        fill
        sizes="(max-width: 1023px) 100vw, 50vw"
        priority
      />
      <figcaption>تصویرسازی مفهومی از یک تجربه دیجیتال</figcaption>
    </figure>
  );
}
