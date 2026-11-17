"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { companyContact } from "@/content/company-profile";
import { useHydrated } from "@/components/ui/use-hydrated";
import { validateArticleLead } from "@/lib/content-automation/leads";
import { leadKinds } from "@/lib/content-automation/types";
const englishKinds: Record<keyof typeof leadKinds, string> = {
  consultation: "Free consultation",
  website: "Website design",
  software: "Software or application",
  ai: "AI implementation",
  automation: "Business automation",
  partnership: "Partnership",
  other: "Other",
};
export function ArticleLeadForm({
  articleId,
  language,
}: {
  articleId: string;
  language: "fa" | "en";
}) {
  const en = language === "en",
    id = `article-lead-${articleId}`;
  const hydrated = useHydrated();
  const [busy, setBusy] = useState(false),
    [errors, setErrors] = useState<Record<string, string>>({}),
    [notice, setNotice] = useState(""),
    [success, setSuccess] = useState(false);
  const started = useRef(0),
    requestId = useRef(""),
    inFlight = useRef(false),
    alertRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    started.current = Date.now();
    requestId.current = crypto.randomUUID();
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const form = event.currentTarget,
      data = new FormData(form),
      raw = Object.fromEntries(data.entries());
    const input = { ...raw, consent: data.get("consent") === "on" },
      checked = validateArticleLead(input, language);
    setNotice("");
    setErrors(checked.errors);
    if (Object.keys(checked.errors).length) {
      form
        .querySelector<HTMLElement>(
          `[name="${Object.keys(checked.errors)[0]}"]`,
        )
        ?.focus();
      return;
    }
    inFlight.current = true;
    setBusy(true);
    try {
      const response = await fetch("/api/article-leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          ...checked.values,
          requestId: requestId.current,
          articleId,
          website: String(data.get("website") || ""),
          startedAt: started.current,
        }),
        signal: AbortSignal.timeout(20000),
      });
      const result = await response.json();
      if (!response.ok) {
        if (result.errors) {
          setErrors(result.errors);
          form
            .querySelector<HTMLElement>(
              `[name="${Object.keys(result.errors)[0]}"]`,
            )
            ?.focus();
        }
        throw new Error(
          en
            ? "We could not save your request. Your entries are preserved; please try again."
            : result.error ||
                "درخواست ذخیره نشد؛ ورودی‌ها حفظ شده‌اند. دوباره تلاش کنید.",
        );
      }
      setSuccess(true);
      setNotice(
        en
          ? "Your request has been saved. The Barmana team can review it and contact you about this request."
          : "درخواست شما ثبت شد و در پنل تیم بارمانا برای بررسی و هماهنگی قرار گرفت.",
      );
      form.reset();
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : en
            ? "Unable to save your request. Please try again."
            : "ثبت درخواست انجام نشد؛ دوباره تلاش کنید.",
      );
      setTimeout(() => alertRef.current?.focus(), 0);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  const labels: Record<string, string> = en
    ? {
        name: "Full name",
        phone: "Phone number",
        email: "Email address",
        company: "Company or organization (optional)",
        kind: "Request type",
        message: "Tell us about your request or project",
        preferredContact: "Preferred contact method",
      }
    : {
        name: "نام و نام خانوادگی",
        phone: "شماره تماس",
        email: "ایمیل",
        company: "نام شرکت یا مجموعه (اختیاری)",
        kind: "نوع درخواست",
        message: "توضیحات درخواست یا پروژه",
        preferredContact: "روش ارتباط ترجیحی",
      };
  const error = (key: string) =>
    errors[key] ? (
      <p className="field-error" id={`${id}-${key}-error`}>
        {errors[key]}
      </p>
    ) : null;
  const attrs = (key: string) => ({
    id: `${id}-${key}`,
    name: key,
    "aria-invalid": Boolean(errors[key]),
    "aria-describedby": errors[key] ? `${id}-${key}-error` : undefined,
  });
  return (
    <section
      className="article-lead-section container"
      aria-labelledby={`${id}-title`}
      lang={language}
      dir={en ? "ltr" : "rtl"}
    >
      <div className="article-lead-intro">
        <span className="eyebrow">
          {en ? "Let’s discuss your next step" : "قدم بعدی کسب‌وکار شما"}
        </span>
        <h2 id={`${id}-title`}>
          {en
            ? "Planning to Modernize Your Business or Build a New Digital Product?"
            : "برای توسعه و هوشمندسازی کسب‌وکار خود به مشاوره نیاز دارید؟"}
        </h2>
        <p>
          {en
            ? "Tell us about your website, software, AI or automation needs. Share your request and our team can review the context and arrange a conversation about the right next steps."
            : "اگر قصد توسعه وب‌سایت، نرم‌افزار یا فرآیندهای کسب‌وکار، استفاده از هوش مصنوعی یا اجرای پروژه تازه‌ای دارید، درخواست خود را ثبت کنید تا تیم ما برای بررسی و هماهنگی با شما ارتباط بگیرد."}
        </p>
      </div>
      {success ? (
        <p className="form-status form-status--success" role="status">
          {notice}
        </p>
      ) : (
        <form className="article-lead-form" onSubmit={submit} noValidate>
          <fieldset disabled={!hydrated || busy}>
            <legend className="sr-only">
              {en
                ? "Project and consultation request"
                : "فرم درخواست مشاوره و همکاری"}
            </legend>
            <div className="article-lead-fields">
              {(["name", "phone", "email", "company"] as const).map((key) => (
                <div key={key}>
                  <label htmlFor={`${id}-${key}`}>
                    {labels[key]}
                    {key !== "company" && <span aria-hidden="true"> *</span>}
                  </label>
                  <input
                    {...attrs(key)}
                    type={
                      key === "email"
                        ? "email"
                        : key === "phone"
                          ? "tel"
                          : "text"
                    }
                    dir={key === "phone" || key === "email" ? "ltr" : undefined}
                    autoComplete={
                      key === "name"
                        ? "name"
                        : key === "phone"
                          ? "tel"
                          : key === "email"
                            ? "email"
                            : "organization"
                    }
                    required={key !== "company"}
                    maxLength={
                      key === "email" ? 254 : key === "company" ? 200 : 100
                    }
                  />
                  {error(key)}
                </div>
              ))}
              <div>
                <label htmlFor={`${id}-kind`}>{labels.kind} *</label>
                <select {...attrs("kind")} defaultValue="consultation">
                  {Object.entries(en ? englishKinds : leadKinds).map(
                    ([value, title]) => (
                      <option key={value} value={value}>
                        {title}
                      </option>
                    ),
                  )}
                </select>
                {error("kind")}
              </div>
              <div>
                <label htmlFor={`${id}-preferredContact`}>
                  {labels.preferredContact} *
                </label>
                <select {...attrs("preferredContact")} defaultValue="email">
                  <option value="email">{en ? "Email" : "ایمیل"}</option>
                  <option value="phone">
                    {en ? "Phone call" : "تماس تلفنی"}
                  </option>
                </select>
                {error("preferredContact")}
              </div>
              <div className="article-lead-wide">
                <label htmlFor={`${id}-message`}>{labels.message} *</label>
                <textarea
                  {...attrs("message")}
                  rows={5}
                  maxLength={5000}
                  required
                />
                {error("message")}
              </div>
            </div>
            <div className="contact-honeypot" aria-hidden="true">
              <label htmlFor={`${id}-website`}>
                {en ? "Website" : "وب‌سایت"}
                <input
                  id={`${id}-website`}
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                />
              </label>
            </div>
            <label className="article-lead-consent">
              <input type="checkbox" {...attrs("consent")} required />
              <span>
                {en
                  ? "I agree to Barmana storing these details and contacting me only about this request."
                  : "با ذخیره این اطلاعات برای رسیدگی و ارتباط درباره همین درخواست موافقم."}
              </span>
            </label>
            {error("consent")}
            <details className="article-lead-privacy">
              <summary>
                {en
                  ? "How we use your information"
                  : "اطلاعات شما چگونه استفاده می‌شود؟"}
              </summary>
              <p>
                {en
                  ? "Your request and the source article are stored in a private database accessible to the authorized Barmana team. An email notification may be sent to our team. We use the details to handle this request, not to enroll you in marketing. For questions, corrections or deletion requests contact: "
                  : "درخواست و مقاله مبدأ در پایگاه داده خصوصی، فقط در دسترس مدیران مجاز بارمانا، ذخیره می‌شوند. ممکن است اعلان ایمیلی برای تیم ارسال شود. اطلاعات برای بررسی همین درخواست استفاده می‌شود و عضویت تبلیغاتی ایجاد نمی‌کند. برای پرسش، اصلاح یا درخواست حذف با این نشانی تماس بگیرید: "}
                <a href={`mailto:${companyContact.email}`} dir="ltr">
                  {companyContact.email}
                </a>
              </p>
            </details>
            <Button type="submit" loading={busy}>
              {en ? "Send request" : "ثبت درخواست"}
            </Button>
            <p className="small-text">
              {en
                ? "No account is required. This request does not subscribe you to marketing emails."
                : "نیازی به ثبت‌نام نیست. این رضایت شامل عضویت در پیام‌های تبلیغاتی نمی‌شود."}
            </p>
          </fieldset>
          {notice && (
            <p
              ref={alertRef}
              tabIndex={-1}
              role="alert"
              className="field-error"
            >
              {notice}
            </p>
          )}
          <noscript>
            {en
              ? "Enable JavaScript to submit this form."
              : "برای ثبت درخواست، جاوااسکریپت را فعال کنید."}
          </noscript>
        </form>
      )}
    </section>
  );
}
