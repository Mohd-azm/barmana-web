import { normalizeDigits, validContactEmail } from "@/lib/contact";
import { leadKinds, type ArticleLeadInput } from "./types";
export function validateArticleLead(
  input: Record<string, unknown>,
  language: "fa" | "en",
) {
  const en = language === "en",
    errors: Record<string, string> = {},
    value = (key: string) =>
      typeof input[key] === "string" ? (input[key] as string).trim() : "";
  const name = value("name"),
    phone = normalizeDigits(value("phone")).replace(/[\s()-]/g, ""),
    email = value("email"),
    company = value("company"),
    message = value("message"),
    kind = value("kind"),
    preferredContact = value("preferredContact");
  if (
    name.length < 2 ||
    name.length > 100 ||
    /[\u0000-\u001f\u007f]/.test(name)
  )
    errors.name = en
      ? "Enter your name (2–100 characters)."
      : "نام را بین ۲ تا ۱۰۰ نویسه وارد کنید.";
  if (!/^\+?[0-9]{7,15}$/.test(phone))
    errors.phone = en
      ? "Enter a valid phone number including your country code."
      : "شماره تماس معتبر با کد کشور وارد کنید.";
  if (!email || !validContactEmail(email))
    errors.email = en
      ? "Enter a valid email address."
      : "ایمیل معتبر وارد کنید.";
  if (company.length > 200 || /[\u0000-\u001f]/.test(company))
    errors.company = en
      ? "Company name is too long."
      : "نام مجموعه بیش از حد مجاز است.";
  if (!Object.hasOwn(leadKinds, kind))
    errors.kind = en ? "Choose a request type." : "نوع درخواست را انتخاب کنید.";
  if (
    message.length < 20 ||
    message.length > 5000 ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(message)
  )
    errors.message = en
      ? "Describe your request in 20–5000 characters."
      : "درخواست را بین ۲۰ تا ۵۰۰۰ نویسه توضیح دهید.";
  if (!["email", "phone"].includes(preferredContact))
    errors.preferredContact = en
      ? "Choose your preferred contact method."
      : "روش ارتباط ترجیحی را مشخص کنید.";
  if (input.consent !== true)
    errors.consent = en
      ? "Your consent is required to process this request."
      : "رضایت شما برای بررسی همین درخواست لازم است.";
  return {
    errors,
    values: {
      name,
      phone,
      email,
      company,
      message,
      kind: kind as ArticleLeadInput["kind"],
      preferredContact:
        preferredContact as ArticleLeadInput["preferredContact"],
      consent: input.consent === true,
    },
  };
}
export function csvCell(value: unknown) {
  let text = String(value ?? "");
  if (/^[\s\uFEFF]*[=+\-@\t\r]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}
