"use client";
import { useId, useRef, useState, type FormEvent } from "react";
import { Info, ShieldCheck } from "lucide-react";
import { PrimaryButton } from "@/components/ui/button";
import { useHydrated } from "@/components/ui/use-hydrated";
import { services } from "@/content/site";
import { contactTopics } from "@/content/pages";
import { CompanyContactLinks } from "./contact-info";
import {
  validateContact,
  type ContactErrors,
  type ContactValues,
} from "@/lib/contact";

export function ContactForm({
  serviceId,
  initialTopic,
  showTopics = false,
}: {
  serviceId?: string;
  initialTopic?: string;
  showTopics?: boolean;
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
  const [reviewed, setReviewed] = useState(false);
  function update(field: keyof ContactValues, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
    setReviewed(false);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateContact(values, showTopics);
    setErrors(nextErrors);
    setReviewed(Object.keys(nextErrors).length === 0);
    const firstError = Object.keys(nextErrors)[0];
    if (firstError)
      formRef.current
        ?.querySelector<HTMLElement>(`[name="${firstError}"]`)
        ?.focus();
  }

  return (
    <>
      <div className="form-notice">
        <Info size={19} aria-hidden="true" />
        <p>
          ثبت آنلاین درخواست هنوز فعال نشده است. می‌توانید اطلاعات فرم را بررسی
          کنید؛ هیچ اطلاعاتی ارسال یا ذخیره نمی‌شود.
        </p>
      </div>
      <CompanyContactLinks />
      <form ref={formRef} noValidate onSubmit={submit} className="contact-form">
        <fieldset className="form-fields" disabled={!hydrated}>
          <legend className="sr-only">بررسی اطلاعات درخواست</legend>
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
            {reviewed && (
              <p className="form-review">
                <ShieldCheck size={20} aria-hidden="true" />
                ساختار اطلاعات فرم معتبر است. ثبت آنلاین فعال نیست و درخواست شما
                ارسال نشده است.
              </p>
            )}
          </div>
          <div className="form-footer">
            <PrimaryButton type="submit">بررسی اطلاعات درخواست</PrimaryButton>
            <span>
              <ShieldCheck size={15} aria-hidden="true" />
              بدون ارسال یا ذخیره اطلاعات
            </span>
          </div>
        </fieldset>
      </form>
      <noscript>
        <p className="form-notice">
          بررسی فرم به اجرای جاوااسکریپت نیاز دارد؛ اطلاعاتی ارسال نمی‌شود.
        </p>
      </noscript>
    </>
  );
}
