import { contactTopics } from "@/content/pages";
export type ContactField = "name" | "phone" | "email" | "message" | "service";
export type ContactErrors = Partial<Record<ContactField, string>>;

export interface ContactValues {
  name: string;
  phone: string;
  email: string;
  service: string;
  message: string;
}

export function normalizeDigits(value: string): string {
  return value.replace(/[۰-۹٠-٩]/g, (digit) =>
    String(digit.charCodeAt(0) - (digit >= "۰" ? 1776 : 1632)),
  );
}

export function validateContact(
  values: ContactValues,
  requireTopic = false,
): ContactErrors {
  const errors: ContactErrors = {};
  if (values.name.trim().length < 2 || values.name.trim().length > 80)
    errors.name = "نام خود را بین ۲ تا ۸۰ نویسه وارد کنید.";
  const phone = normalizeDigits(values.phone).replace(/[\s()-]/g, "");
  if (!/^(?:09\d{9}|(?:\+98|0098)9\d{9})$/.test(phone))
    errors.phone = "یک شماره همراه معتبر وارد کنید؛ مانند ۰۹۱۲۳۴۵۶۷۸۹.";
  if (
    values.email &&
    (values.email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))
  )
    errors.email = "نشانی ایمیل را به‌درستی وارد کنید.";
  if (values.message.trim().length < 10 || values.message.length > 2000)
    errors.message = "درباره درخواست خود بین ۱۰ تا ۲۰۰۰ نویسه بنویسید.";
  if (
    requireTopic &&
    !contactTopics.some((topic) => topic.id === values.service)
  )
    errors.service = "موضوع پیام را انتخاب کنید.";
  return errors;
}
