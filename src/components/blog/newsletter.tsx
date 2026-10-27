"use client";
import { useId, useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { PrimaryButton } from "@/components/ui/button";
import { useHydrated } from "@/components/ui/use-hydrated";
import { OptimizedImage } from "@/components/ui/optimized-image";
export function Newsletter() {
  const id = useId();
  const hydrated = useHydrated();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [reviewed, setReviewed] = useState(false);
  function submit(event: FormEvent) {
    event.preventDefault();
    const valid =
      email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    setError(valid ? "" : "یک نشانی ایمیل معتبر وارد کنید.");
    setReviewed(valid);
    if (!valid) document.getElementById(id)?.focus();
  }
  return (
    <section
      className="newsletter container"
      aria-labelledby="newsletter-title"
    >
      <OptimizedImage
        src="/images/mountain-horizon.webp"
        alt=""
        width={1600}
        height={530}
        fill
      />
      <div className="newsletter__copy">
        <span className="eyebrow">عضویت در خبرنامه</span>
        <h2 id="newsletter-title">از تازه‌ترین مطالب بارمانا باخبر شوید.</h2>
        <p>
          خبرنامه هنوز به سرویس ارسال متصل نیست؛ عضویت در حال حاضر ثبت نمی‌شود.
        </p>
      </div>
      <form noValidate onSubmit={submit}>
        <fieldset className="form-fields" disabled={!hydrated}>
          <legend className="sr-only">بررسی ایمیل خبرنامه</legend>
          <label className="sr-only" htmlFor={id}>
            ایمیل خبرنامه
          </label>
          <div className="newsletter__fields">
            <input
              type="email"
              dir="ltr"
              id={id}
              autoComplete="email"
              placeholder="نشانی ایمیل شما"
              maxLength={254}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
                setReviewed(false);
              }}
              required
              aria-invalid={Boolean(error)}
              aria-describedby={`${id}-status`}
            />
            <PrimaryButton type="submit">بررسی ایمیل</PrimaryButton>
          </div>
          <p id={`${id}-status`} role={error ? "alert" : "status"}>
            {error ||
              (reviewed
                ? "ایمیل معتبر است؛ سرویس خبرنامه متصل نیست و عضویت ثبت نشده است."
                : "ایمیل شما ارسال یا ذخیره نمی‌شود.")}
          </p>
        </fieldset>
        <noscript>
          <p>بررسی ایمیل به اجرای جاوااسکریپت نیاز دارد؛ عضویتی ثبت نمی‌شود.</p>
        </noscript>
      </form>
      <Send className="newsletter__icon" size={40} aria-hidden="true" />
    </section>
  );
}
