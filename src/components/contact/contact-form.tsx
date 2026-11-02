"use client";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Info, ShieldCheck } from "lucide-react";
import { PrimaryButton } from "@/components/ui/button";
import { useHydrated } from "@/components/ui/use-hydrated";
import { services } from "@/content/site";
import { contactTopics } from "@/content/pages";
import { CompanyContactLinks } from "./contact-info";
import {
  estimateProject,
  estimateSummaryRows,
  type PricingSelection,
} from "@/lib/pricing";
import {
  validateContact,
  type ContactErrors,
  type ContactValues,
  type ContactKind,
} from "@/lib/contact";

export function ContactForm({
  serviceId,
  initialTopic,
  showTopics = false,
  kind = "contact",
  estimate,
}: {
  serviceId?: string;
  initialTopic?: string;
  showTopics?: boolean;
  kind?: ContactKind;
  estimate?: PricingSelection;
}) {
  const id = useId();
  const hydrated = useHydrated();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<ContactValues>({
    name: "",
    phone: "",
    email: "",
    service: initialTopic ?? serviceId ?? "",
    message: "",
  });
  const [errors, setErrors] = useState<ContactErrors>({});
  const [delivery, setDelivery] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  const [deliveryError, setDeliveryError] = useState("");
  const [receipt, setReceipt] = useState("");
  const [website, setWebsite] = useState("");
  const [shareEstimate, setShareEstimate] = useState(false);
  const requestId = useRef<string | undefined>(undefined);
  const submitting = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      controller.current?.abort();
    };
  }, []);
  function update(field: keyof ContactValues, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
    setDelivery("idle");
    setDeliveryError("");
    requestId.current = undefined;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || delivery === "sent") return;
    const nextErrors = validateContact(values, showTopics);
    setErrors(nextErrors);
    const firstError = Object.keys(nextErrors)[0];
    if (firstError) {
      formRef.current
        ?.querySelector<HTMLElement>(`[name="${firstError}"]`)
        ?.focus();
      return;
    }
    submitting.current = true;
    setDelivery("sending");
    setDeliveryError("");
    requestId.current ??= crypto.randomUUID();
    const abort = new AbortController();
    controller.current = abort;
    const timeout = setTimeout(() => abort.abort(), 25_000);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        signal: abort.signal,
        body: JSON.stringify({
          ...values,
          kind,
          sourcePath: location.pathname,
          website,
          requestId: requestId.current,
          ...(estimate && shareEstimate
            ? { estimate, estimateConsent: true }
            : {}),
        }),
      });
      const payload = await response.json();
      if (!mounted.current) return;
      if (
        response.status === 202 &&
        payload.status === "accepted" &&
        payload.requestId === requestId.current
      ) {
        setReceipt(payload.requestId);
        setDelivery("sent");
      } else {
        if (
          response.status === 422 &&
          payload.errors &&
          typeof payload.errors === "object"
        ) {
          const fields: ContactErrors = {};
          for (const field of [
            "name",
            "phone",
            "email",
            "service",
            "message",
          ] as const)
            if (typeof payload.errors[field] === "string")
              fields[field] = payload.errors[field].slice(0, 200);
          setErrors(fields);
        }
        setDeliveryError(
          typeof payload.message === "string"
            ? payload.message.slice(0, 500)
            : "ارسال درخواست تأیید نشد؛ لطفاً از راه‌های تماس مستقیم استفاده کنید.",
        );
        setDelivery("error");
      }
    } catch {
      if (mounted.current) {
        setDeliveryError(
          "ارتباط با سرویس ارسال برقرار نشد. اطلاعات فرم حفظ شده است؛ برای پیگیری با ما تماس بگیرید.",
        );
        setDelivery("error");
      }
    } finally {
      clearTimeout(timeout);
      submitting.current = false;
      if (controller.current === abort) controller.current = null;
    }
  }

  return (
    <>
      <div className="form-notice">
        <Info size={19} aria-hidden="true" />
        <p>
          اطلاعات این فرم از طریق ایمیل شرکت برای بررسی درخواست شما به تیم
          بارمانا فرستاده می‌شود. لطفاً اطلاعات محرمانه یا رمز عبور ارسال نکنید.
        </p>
      </div>
      <CompanyContactLinks />
      <form ref={formRef} noValidate onSubmit={submit} className="contact-form">
        <fieldset
          className="form-fields"
          disabled={!hydrated || delivery === "sending" || delivery === "sent"}
          aria-busy={delivery === "sending"}
        >
          <legend className="sr-only">ارسال درخواست همکاری</legend>
          {estimate && (
            <section
              className="estimate-consent"
              aria-label="خلاصه انتخاب‌های پروژه"
            >
              <h3>خلاصه انتخاب‌های شما</h3>
              <dl>
                {estimateSummaryRows(estimateProject(estimate))
                  .slice(0, 5)
                  .map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
              </dl>
              <label>
                <input
                  type="checkbox"
                  checked={shareEstimate}
                  onChange={(event) => {
                    setShareEstimate(event.target.checked);
                    requestId.current = undefined;
                  }}
                />
                مایلم این خلاصه همراه درخواست برای تیم بارمانا ایمیل شود.
              </label>
              <p>ارسال این خلاصه به معنی پذیرش قیمت یا انعقاد قرارداد نیست.</p>
            </section>
          )}
          <div hidden aria-hidden="true">
            <label htmlFor={`${id}-website`}>
              وب‌سایت
              <input
                id={`${id}-website`}
                name="website"
                autoComplete="off"
                tabIndex={-1}
                value={website}
                onChange={(event) => setWebsite(event.target.value)}
              />
            </label>
          </div>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor={`${id}-name`}>
                نام و نام خانوادگی <span aria-hidden="true">*</span>
              </label>
              <input
                id={`${id}-name`}
                name="name"
                autoComplete="name"
                maxLength={80}
                required
                value={values.name}
                onChange={(e) => update("name", e.target.value)}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? `${id}-name-error` : undefined}
                placeholder="نام شما"
              />
              {errors.name && (
                <p className="field-error" id={`${id}-name-error`}>
                  {errors.name}
                </p>
              )}
            </div>
            <div className="form-field">
              <label htmlFor={`${id}-phone`}>
                شماره همراه <span aria-hidden="true">*</span>
              </label>
              <input
                id={`${id}-phone`}
                name="phone"
                type="tel"
                inputMode="tel"
                dir="ltr"
                autoComplete="tel"
                maxLength={20}
                required
                value={values.phone}
                onChange={(e) => update("phone", e.target.value)}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={
                  errors.phone ? `${id}-phone-error` : undefined
                }
                placeholder="۰۹۱۲۳۴۵۶۷۸۹"
              />
              {errors.phone && (
                <p className="field-error" id={`${id}-phone-error`}>
                  {errors.phone}
                </p>
              )}
            </div>
            <div className="form-field">
              <label htmlFor={`${id}-email`}>
                ایمیل <span className="field-optional">(اختیاری)</span>
              </label>
              <input
                id={`${id}-email`}
                name="email"
                type="email"
                dir="ltr"
                autoComplete="email"
                maxLength={254}
                value={values.email}
                onChange={(e) => update("email", e.target.value)}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={
                  errors.email ? `${id}-email-error` : undefined
                }
                placeholder="نشانی ایمیل شما"
              />
              {errors.email && (
                <p className="field-error" id={`${id}-email-error`}>
                  {errors.email}
                </p>
              )}
            </div>
            <div className="form-field">
              <label htmlFor={`${id}-service`}>
                {showTopics ? "موضوع پیام" : "زمینه همکاری"}
                {showTopics && <span aria-hidden="true"> *</span>}
              </label>
              <select
                id={`${id}-service`}
                name="service"
                required={showTopics}
                aria-invalid={Boolean(errors.service)}
                aria-describedby={
                  errors.service ? `${id}-service-error` : undefined
                }
                value={values.service}
                onChange={(e) => update("service", e.target.value)}
              >
                <option value="">
                  {showTopics ? "انتخاب موضوع" : "انتخاب خدمت"}
                </option>
                {(showTopics ? contactTopics : services).map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.title}
                  </option>
                ))}
              </select>
              {errors.service && (
                <p className="field-error" id={`${id}-service-error`}>
                  {errors.service}
                </p>
              )}
            </div>
          </div>
          <div className="form-field">
            <label htmlFor={`${id}-message`}>
              کمی درباره درخواست‌تان بنویسید <span aria-hidden="true">*</span>
            </label>
            <textarea
              id={`${id}-message`}
              name="message"
              rows={3}
              maxLength={2000}
              required
              value={values.message}
              onChange={(e) => update("message", e.target.value)}
              aria-invalid={Boolean(errors.message)}
              aria-describedby={
                errors.message ? `${id}-message-error` : undefined
              }
              placeholder="چه ایده‌ای دارید یا کدام چالش کسب‌وکارتان را می‌خواهید حل کنید؟"
            />
            {errors.message && (
              <p className="field-error" id={`${id}-message-error`}>
                {errors.message}
              </p>
            )}
          </div>
          {Object.values(errors).some(Boolean) && (
            <p role="alert" className="field-error">
              لطفاً موارد مشخص‌شده در فرم را اصلاح کنید.
            </p>
          )}
          <div role="status" aria-live="polite">
            {delivery === "sent" && (
              <p className="form-review">
                <ShieldCheck size={20} aria-hidden="true" />
                <span>
                  درخواست شما برای ارسال به تیم بارمانا پذیرفته شد.
                  <br />
                  شناسه درخواست:{" "}
                  <bdi className="contact-request-id">{receipt}</bdi>
                </span>
              </p>
            )}
          </div>
          {delivery === "error" && (
            <p className="field-error" role="alert">
              {deliveryError}
            </p>
          )}
          <div className="form-footer">
            <PrimaryButton type="submit" loading={delivery === "sending"}>
              {delivery === "sent" ? "درخواست ارسال شد" : "ارسال درخواست"}
            </PrimaryButton>
            <span>
              <ShieldCheck size={15} aria-hidden="true" />
              استفاده از اطلاعات برای بررسی درخواست شما
            </span>
          </div>
        </fieldset>
      </form>
      <noscript>
        <p className="form-notice">
          ارسال فرم به اجرای جاوااسکریپت نیاز دارد؛ می‌توانید از راه‌های تماس
          مستقیم استفاده کنید.
        </p>
      </noscript>
    </>
  );
}
