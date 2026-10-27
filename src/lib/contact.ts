import { contactTopics } from "@/content/pages";
import { services } from "@/content/site";
export type ContactField = "name" | "phone" | "email" | "message" | "service";
export type ContactErrors = Partial<Record<ContactField, string>>;

export interface ContactValues {
  name: string;
  phone: string;
  email: string;
  service: string;
  message: string;
}

export type ContactKind = "project" | "consultation" | "contact";
export const contactKindLabels: Record<ContactKind, string> = {
  project: "درخواست همکاری",
  consultation: "درخواست مشاوره",
  contact: "پیام تماس",
};
export const validContactKinds = Object.keys(
  contactKindLabels,
) as ContactKind[];
export function contactServiceTitle(kind: ContactKind, id: string): string {
  return (
    (kind === "contact" ? contactTopics : services).find(
      (item) => item.id === id,
    )?.title ?? "انتخاب نشده"
  );
}
export function validContactEmail(value: string): boolean {
  return (
    value.length <= 254 &&
    value.split("@")[0].length <= 64 &&
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(
      value,
    ) &&
    value
      .split("@")[1]
      .split(".")
      .every((label) => label.length <= 63)
  );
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
  if (
    values.name.trim().length < 2 ||
    values.name.trim().length > 80 ||
    /[\u0000-\u001f\u007f]/.test(values.name)
  )
    errors.name = "نام خود را بین ۲ تا ۸۰ نویسه وارد کنید.";
  const phone = normalizeDigits(values.phone).replace(/[\s()-]/g, "");
  if (!/^(?:09\d{9}|(?:\+98|0098)9\d{9})$/.test(phone))
    errors.phone = "یک شماره همراه معتبر وارد کنید؛ مانند ۰۹۱۲۳۴۵۶۷۸۹.";
  if (values.email && !validContactEmail(values.email))
    errors.email = "نشانی ایمیل را به‌درستی وارد کنید.";
  if (values.message.trim().length < 10 || values.message.length > 2000)
    errors.message = "درباره درخواست خود بین ۱۰ تا ۲۰۰۰ نویسه بنویسید.";
  if (
    requireTopic &&
    !contactTopics.some((topic) => topic.id === values.service)
  )
    errors.service = "موضوع پیام را انتخاب کنید.";
  if (
    !requireTopic &&
    values.service &&
    !services.some((item) => item.id === values.service)
  )
    errors.service = "یک خدمت معتبر انتخاب کنید.";
  return errors;
}
