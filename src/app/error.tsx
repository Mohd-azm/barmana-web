"use client";
import { Button } from "@/components/ui/button";
export default function PageError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main id="main-content" className="container page-section">
      <h1>بارگذاری صفحه کامل نشد</h1>
      <p>
        ارتباط یا بارگذاری صفحه با مشکل روبه‌رو شد. دوباره تلاش کنید یا از
        راه‌های تماس رسمی استفاده کنید.
      </p>
      <Button onClick={reset}>تلاش دوباره</Button>
    </main>
  );
}
