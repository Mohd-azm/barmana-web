import {
  contactKindLabels,
  contactServiceTitle,
  type ContactKind,
  type ContactValues,
} from "../../lib/contact";
import { estimateSummaryRows, type PricingEstimate } from "../../lib/pricing";

export interface ContactEmail {
  values: ContactValues;
  kind: ContactKind;
  sourcePath: string;
  requestId: string;
  estimate?: PricingEstimate;
  extraRows?: readonly (readonly [string, string])[];
}
export function escapeEmailHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character]!,
  );
}

export function renderContactEmail(input: ContactEmail): {
  subject: string;
  text: string;
  html: string;
} {
  const { values, kind, requestId, sourcePath } = input;
  const rows = [
    ["نوع درخواست", contactKindLabels[kind]],
    ["نام و نام خانوادگی", values.name],
    ["شماره همراه", values.phone],
    ["ایمیل متقاضی", values.email || "وارد نشده"],
    ["خدمت یا موضوع", contactServiceTitle(kind, values.service)],
    ["متن درخواست", values.message],
    ["صفحه مبدأ", sourcePath],
    ["شناسه درخواست", requestId],
    ...(input.extraRows || []).map(([label, value]) => [label, value]),
    ...(input.estimate
      ? estimateSummaryRows(input.estimate).map(([label, value]) => [
          `برآورد · ${label}`,
          value,
        ])
      : []),
  ];
  // Email clients need inline CSS; these values mirror Barmana's central brand tokens.
  const theme = {
    navy: "#061B30",
    brand: "#44E0D6",
    background: "#F2F6FB",
    surface: "#FFFFFF",
    ink: "#0B1F36",
    muted: "#60758B",
    border: "#E5EDF5",
  };
  const tableRows = rows
    .map(([label, value], index) => {
      const direction =
        [2, 3, 6, 7].includes(index) || label.endsWith("نسخه تعرفه")
          ? "ltr"
          : "rtl";
      return `<tr><th scope="row" style="width:32%;padding:16px;text-align:right;vertical-align:top;border-bottom:1px solid ${theme.border};background:${theme.background};font-weight:600">${escapeEmailHtml(label)}</th><td dir="${direction}" style="padding:16px;text-align:right;vertical-align:top;border-bottom:1px solid ${theme.border};word-break:break-word;overflow-wrap:anywhere">${escapeEmailHtml(value).replace(/\r?\n/g, "<br>")}</td></tr>`;
    })
    .join("");
  return {
    subject: `${contactKindLabels[kind]} از وب‌سایت بارمانا | ${requestId}`,
    text: `بارمانا — ${contactKindLabels[kind]}\n\n${rows.map(([label, value]) => `${label}: ${value}`).join("\n\n")}\n\nاین پیام از فرم وب‌سایت بارمانا ارسال شده است.`,
    html: `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:24px 8px;background:${theme.background};color:${theme.ink};font-family:Vazirmatn,Tahoma,Arial,sans-serif;font-size:15px;line-height:1.9"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center"><table role="presentation" width="640" cellspacing="0" cellpadding="0" style="width:100%;max-width:640px;background:${theme.surface};border:1px solid ${theme.border};border-radius:16px;overflow:hidden"><tr><td style="padding:28px;background:${theme.navy};color:${theme.surface}"><p style="margin:0 0 8px;color:${theme.brand};font-size:14px">وب‌سایت بارمانا</p><h1 style="margin:0;font-size:24px;line-height:1.6">${contactKindLabels[kind]}</h1></td></tr><tr><td style="padding:24px"><table aria-label="اطلاعات درخواست" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;border:1px solid ${theme.border};table-layout:fixed">${tableRows}</table></td></tr><tr><td style="padding:0 24px 24px;color:${theme.muted};font-size:13px">برای پاسخ به متقاضی، از نشانی پاسخ ایمیل در صورت ارائه، یا شماره همراه درج‌شده استفاده کنید. اطلاعات این پیام برای بررسی درخواست همکاری ارسال شده است.</td></tr></table></td></tr></table></body></html>`,
  };
}
