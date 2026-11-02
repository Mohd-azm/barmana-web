"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Calculator, ShieldCheck } from "lucide-react";
import {
  projectTypes,
  developmentMethods,
  complexities,
  pricingFeatures,
  pricingConditions,
  type ProjectTypeId,
  type DevelopmentMethod,
} from "@/content/pricing";
import {
  estimateProject,
  estimateSummaryRows,
  formatPriceRange,
  formatToman,
  resolveFeatures,
  removeFeature,
  type PricingSelection,
} from "@/lib/pricing";
import {
  useSiteActions,
  ContactButton,
} from "@/components/providers/site-interactions";
import { Button } from "@/components/ui/button";
import { SiteLink } from "@/components/ui/site-link";

const steps = [
  "نوع پروژه",
  "روش توسعه",
  "امکانات",
  "پیچیدگی",
  "خلاصه و برآورد",
];
export function PricingCalculator({
  initialProject,
}: {
  initialProject?: ProjectTypeId;
}) {
  const [step, setStep] = useState(0);
  const [chosen, setChosen] = useState(Boolean(initialProject));
  const [selection, setSelection] = useState<PricingSelection>({
    projectType: initialProject ?? "corporate",
    method: "advisory",
    complexity: "simple",
    features: [],
  });
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const interacted = useRef(false);
  const { openContact } = useSiteActions();
  const project = projectTypes.find((p) => p.id === selection.projectType)!;
  const estimate = estimateProject(selection);
  useEffect(() => {
    if (interacted.current) heading.current?.focus();
  }, [step]);
  function go(next: number) {
    if (step === 0 && !chosen && next > step) {
      setError("نوع پروژه را انتخاب کنید.");
      return;
    }
    interacted.current = true;
    setError("");
    setStep(next);
  }
  function chooseProject(id: ProjectTypeId) {
    const next = projectTypes.find((item) => item.id === id)!;
    setChosen(true);
    setError("");
    setSelection((current) => ({
      ...current,
      projectType: id,
      method: next.methods.includes(current.method)
        ? current.method
        : "advisory",
      features: resolveFeatures(id, current.features),
    }));
  }
  return (
    <div className="calculator-layout">
      <section className="calculator-card" aria-label="محاسبه‌گر هزینه پروژه">
        <ol className="calculator-progress" aria-label="مراحل برآورد">
          {steps.map((label, index) => (
            <li key={label} aria-current={step === index ? "step" : undefined}>
              <span>{new Intl.NumberFormat("fa-IR").format(index + 1)}</span>
              {index < step ? (
                <button type="button" onClick={() => go(index)}>
                  {label}
                </button>
              ) : (
                <span>{label}</span>
              )}
            </li>
          ))}
        </ol>
        <h2 tabIndex={-1} ref={heading} className="calculator-heading">
          {steps[step]}
        </h2>
        <p className="calculator-intro">
          {
            [
              "چه راهکاری برای کسب‌وکارتان در نظر دارید؟",
              "اگر هنوز تصمیم نگرفته‌اید، مشاوره فنی را انتخاب کنید.",
              "فقط امکانات مرتبط نمایش داده می‌شوند؛ پیش‌نیازها خودکار و بدون تکرار انتخاب می‌شوند.",
              "انتخاب شما به شناخت بهتر دامنه کار کمک می‌کند.",
              "خلاصه انتخاب‌ها را بررسی کنید؛ این نتیجه قیمت قطعی نیست.",
            ][step]
          }
        </p>
        {step === 0 && (
          <fieldset className="calculator-options">
            <legend className="sr-only">انتخاب نوع پروژه</legend>
            {projectTypes.map((item) => (
              <label
                className={`option-card ${chosen && selection.projectType === item.id ? "is-selected" : ""}`}
                key={item.id}
              >
                <input
                  type="radio"
                  name="project-type"
                  checked={chosen && selection.projectType === item.id}
                  onChange={() => chooseProject(item.id)}
                />
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.description}</small>
                </span>
              </label>
            ))}
          </fieldset>
        )}
        {step === 1 && (
          <fieldset className="calculator-options">
            <legend className="sr-only">انتخاب روش توسعه</legend>
            {developmentMethods
              .filter((method) => project.methods.includes(method.id))
              .map((method) => (
                <label
                  className={`option-card ${selection.method === method.id ? "is-selected" : ""}`}
                  key={method.id}
                >
                  <input
                    type="radio"
                    name="development-method"
                    checked={selection.method === method.id}
                    onChange={() =>
                      setSelection({
                        ...selection,
                        method: method.id as DevelopmentMethod,
                      })
                    }
                  />
                  <span>
                    <strong>{method.title}</strong>
                    <small>{method.description}</small>
                  </span>
                </label>
              ))}
          </fieldset>
        )}
        {step === 2 && (
          <fieldset className="calculator-options calculator-options--features">
            <legend className="sr-only">انتخاب امکانات</legend>
            {pricingFeatures
              .filter((feature) => project.features.includes(feature.id))
              .map((feature) => (
                <label
                  className={`option-card ${selection.features.includes(feature.id) ? "is-selected" : ""}`}
                  key={feature.id}
                >
                  <input
                    type="checkbox"
                    checked={selection.features.includes(feature.id)}
                    onChange={(event) =>
                      setSelection({
                        ...selection,
                        features: event.target.checked
                          ? resolveFeatures(project.id, [
                              ...selection.features,
                              feature.id,
                            ])
                          : removeFeature(
                              project.id,
                              selection.features,
                              feature.id,
                            ),
                      })
                    }
                  />
                  <span>
                    <strong>{feature.title}</strong>
                    <small>{feature.description}</small>
                    {feature.requires?.length ? (
                      <small>
                        پیش‌نیاز:{" "}
                        {feature.requires
                          .map(
                            (id) =>
                              pricingFeatures.find((f) => f.id === id)?.title,
                          )
                          .join("، ")}
                      </small>
                    ) : null}
                  </span>
                </label>
              ))}
          </fieldset>
        )}
        {step === 3 && (
          <fieldset className="calculator-options">
            <legend className="sr-only">انتخاب پیچیدگی</legend>
            {complexities.map((item) => (
              <label
                className={`option-card ${selection.complexity === item.id ? "is-selected" : ""}`}
                key={item.id}
              >
                <input
                  type="radio"
                  name="complexity"
                  checked={selection.complexity === item.id}
                  onChange={() =>
                    setSelection({ ...selection, complexity: item.id })
                  }
                />
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.description}</small>
                </span>
              </label>
            ))}
          </fieldset>
        )}
        {step === 4 && (
          <div className="calculator-result">
            <dl className="estimate-summary">
              {estimateSummaryRows(estimate)
                .filter(([label]) => label !== "نسخه تعرفه")
                .map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
            </dl>
            <h3>اجزای برآورد</h3>
            <ul className="estimate-lines">
              <li>
                <span>هزینه پایه</span>
                <span>
                  {estimate.base
                    ? formatPriceRange(estimate.base)
                    : "نیازمند استعلام"}
                </span>
              </li>
              <li>
                <span>هزینه مرتبط با روش توسعه</span>
                <span>
                  {estimate.methodRange
                    ? formatPriceRange(estimate.methodRange)
                    : "نیازمند استعلام"}
                </span>
              </li>
              <li>
                <span>ضریب پیچیدگی</span>
                <span>
                  {estimate.complexityMultiplier !== null
                    ? new Intl.NumberFormat("fa-IR").format(
                        estimate.complexityMultiplier,
                      )
                    : "پس از بررسی و تأیید تعرفه"}
                </span>
              </li>
              {estimate.lines.map((line) => (
                <li key={line.id}>
                  <span>{line.title}</span>
                  <span>
                    {line.included
                      ? "در هزینه پایه لحاظ شده"
                      : line.range
                        ? formatPriceRange(line.range)
                        : "نیازمند استعلام"}
                  </span>
                </li>
              ))}
            </ul>
            {estimate.recurring.length > 0 && (
              <>
                <h3>هزینه‌های دوره‌ای احتمالی</h3>
                <ul className="estimate-lines">
                  {estimate.recurring.map((fee) => (
                    <li key={fee.id}>
                      <span>{fee.title}</span>
                      <span>
                        {fee.range
                          ? `${formatPriceRange(fee.range)}، ${fee.period === "monthly" ? "ماهانه" : "سالانه"}`
                          : "مبلغ و دوره طبق توافق"}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <h3>موارد خارج از برآورد</h3>
            <ul className="estimate-exclusions">
              {pricingConditions.exclusions.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
            <p className="estimate-disclaimer">
              <ShieldCheck size={20} aria-hidden="true" />
              {pricingConditions.disclaimer}
            </p>
            <div className="calculator-cta">
              <Button
                onClick={() =>
                  openContact("project", project.serviceId, selection)
                }
              >
                ارسال درخواست بررسی دقیق
              </Button>
              <ContactButton mode="consultation" variant="outline">
                دریافت مشاوره برای این پروژه
              </ContactButton>
            </div>
            <p className="form-hint">
              در فرم بعد می‌توانید با انتخاب گزینه اجازه، خلاصه را همراه درخواست
              ایمیل کنید؛ هیچ اطلاعاتی خودکار ثبت نمی‌شود.
            </p>
          </div>
        )}
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <div className="calculator-navigation">
          {step > 0 && (
            <Button variant="outline" onClick={() => go(step - 1)}>
              مرحله قبل
            </Button>
          )}
          {step < 4 && (
            <Button onClick={() => go(step + 1)}>
              {step === 3 ? "مشاهده برآورد" : "مرحله بعد"}
            </Button>
          )}
          {step === 4 && (
            <Button variant="ghost" onClick={() => go(0)}>
              ویرایش انتخاب‌ها
            </Button>
          )}
        </div>
      </section>
      <aside className="calculator-aside" aria-label="برآورد به‌روز">
        <span className="sales-icon">
          <Calculator size={28} aria-hidden="true" />
        </span>
        <h2>برآوردی شفاف، شروعی روشن</h2>
        <p>
          گزینه‌ها را انتخاب کنید و برای پیشنهاد دقیق، نیازها را با ما در میان
          بگذارید.
        </p>
        <output className="estimate-total" aria-live="polite">
          {!chosen
            ? "نوع پروژه را انتخاب کنید"
            : estimate.range
              ? formatPriceRange(estimate.range)
              : "نیازمند بررسی و استعلام"}
        </output>
        {chosen && estimate.startingFrom !== null && (
          <p className="starting-price">
            شروع سرویس پایه از{" "}
            <strong>{formatToman(estimate.startingFrom)}</strong>
            <small>این مبلغ، هزینه کل امکانات انتخابی نیست.</small>
          </p>
        )}
        <p>
          {chosen
            ? estimate.reason
            : "برای دریافت برآورد متناسب، نوع پروژه و امکانات مورد نیاز را مشخص کنید."}
        </p>
        <ul className="calculator-assurances">
          <li>
            <Check size={17} aria-hidden="true" />
            اطلاعات شخصی برای محاسبه لازم نیست.
          </li>
          <li>
            <Check size={17} aria-hidden="true" />
            انتخاب‌ها تا پایان همین فرآیند حفظ می‌شوند.
          </li>
          <li>
            <Check size={17} aria-hidden="true" />
            پیشنهاد نهایی پس از نیازسنجی ارائه می‌شود.
          </li>
        </ul>
        <SiteLink className="text-link" href="/services/digital-menu">
          آشنایی با منوی دیجیتال
        </SiteLink>
      </aside>
    </div>
  );
}
