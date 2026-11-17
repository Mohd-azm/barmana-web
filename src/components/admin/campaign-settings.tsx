"use client";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { adminRequest } from "@/lib/cms/client";
import type { Campaign } from "@/lib/content-automation/types";
import { useHydrated } from "@/components/ui/use-hydrated";
export function CampaignSettings({
  initial,
  authors,
  csrf,
  providerReady,
  onSaved,
}: {
  initial: Campaign;
  authors: { id: string; name: string }[];
  csrf: string;
  providerReady: boolean;
  onSaved: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const hydrated = useHydrated();
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget),
      micros = (key: string) => Math.round(Number(form.get(key)) * 1000000);
    setBusy(true);
    setError("");
    try {
      await adminRequest("automation", csrf, "POST", {
        action: "settings",
        language: initial.language,
        version: initial.version,
        clock: form.get("clock"),
        startDate: form.get("startDate") || null,
        endDate: form.get("endDate") || null,
        authorId: form.get("authorId"),
        dailyBudgetMicros: micros("daily"),
        monthlyBudgetMicros: micros("monthly"),
        articleBudgetMicros: micros("article"),
        active: initial.active,
      });
      await onSaved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function toggle() {
    if (
      !initial.active &&
      !window.confirm(
        "این برنامه از روز شروع، با سقف هزینه ذخیره‌شده و فقط برای موضوعات ثبت‌شده فعال شود؟",
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      await adminRequest("automation", csrf, "POST", {
        action: "settings",
        language: initial.language,
        version: initial.version,
        active: !initial.active,
      });
      await onSaved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const enabled =
    providerReady &&
    initial.dailyBudgetMicros > 0 &&
    initial.monthlyBudgetMicros > 0 &&
    initial.articleBudgetMicros > 0;
  return (
    <section
      className="cms-panel automation-campaign"
      aria-label={initial.language === "fa" ? "برنامه فارسی" : "برنامه انگلیسی"}
    >
      <h2>
        {initial.language === "fa"
          ? "انتشار فارسی — ایران"
          : "انتشار انگلیسی — لندن"}
      </h2>
      <p>
        <bdi>{initial.timezone}</bdi> · {initial.active ? "فعال" : "متوقف"} ·
        روزانه یک مقاله
      </p>
      <form onSubmit={save}>
        <fieldset disabled={!hydrated || busy}>
          <div className="automation-settings-grid">
            <label>
              ساعت محلی انتشار
              <input
                name="clock"
                type="time"
                required
                defaultValue={initial.clock}
              />
            </label>
            <label>
              نویسنده
              <select
                name="authorId"
                required
                defaultValue={initial.authorId || authors[0]?.id || ""}
              >
                {authors.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              تاریخ شروع (میلادی)
              <input
                name="startDate"
                type="date"
                defaultValue={initial.startDate || ""}
              />
            </label>
            <label>
              تاریخ پایان (اختیاری، میلادی)
              <input
                name="endDate"
                type="date"
                defaultValue={initial.endDate || ""}
              />
            </label>
          </div>
          <p className="small-text">
            بدون تاریخ شروع، پیش‌فرض فردای فعال‌سازی در همین منطقه زمانی است.
            ساعت لندن با تغییر ساعت بریتانیا هماهنگ می‌شود. تولید نوبت اول
            بلافاصله پس از فعال‌سازی آغاز می‌شود؛ اگر تا ظهر فردا کمتر از ۲۴
            ساعت مانده، می‌توانید شروع دیرتری انتخاب کنید.
          </p>
          <div className="automation-settings-grid">
            {[
              ["daily", "سقف روزانه این زبان", initial.dailyBudgetMicros],
              ["monthly", "سقف ماهانه این زبان", initial.monthlyBudgetMicros],
              ["article", "سقف هر مقاله", initial.articleBudgetMicros],
            ].map(([name, label, value]) => (
              <label key={String(name)}>
                {label} (دلار)
                <input
                  name={String(name)}
                  type="number"
                  min="0"
                  max="10000"
                  step="0.01"
                  required
                  defaultValue={Number(value) / 1000000}
                />
              </label>
            ))}
          </div>
          <p className="small-text">
            صفر یعنی فراخوانی پولی مجاز نیست. دوره‌های بودجه بر اساس UTC هستند.
            هزینه هر فراخوانی از سقف محافظه‌کارانه سرور رزرو می‌شود؛ این ارقام
            صورت‌حساب قطعی سرویس نیستند.
          </p>
          <Button type="submit" variant="outline" loading={busy}>
            ذخیره تنظیمات
          </Button>
        </fieldset>
      </form>
      <div className="cms-actions">
        <Button
          onClick={toggle}
          loading={busy}
          disabled={!initial.active && !enabled}
        >
          {initial.active ? "توقف انتشار خودکار" : "فعال‌سازی کمپین"}
        </Button>
      </div>
      {!enabled && !initial.active && (
        <p className="small-text">
          فعال‌سازی به اتصال سرویس و ثبت سقف‌های مثبت نیاز دارد؛ نصب، انتشار
          واقعی را آغاز نمی‌کند.
        </p>
      )}
      {error && (
        <p role="alert" className="cms-error">
          {error}
        </p>
      )}
    </section>
  );
}
