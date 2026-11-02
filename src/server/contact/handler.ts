import { createHash } from "node:crypto";
import { isIP } from "node:net";
import {
  normalizeDigits,
  validateContact,
  validContactKinds,
  type ContactKind,
  type ContactValues,
} from "../../lib/contact";
import type { ContactEmail } from "./email-template";
import { SubmissionGate } from "./submission-gate";
import { estimateProject, parsePricingSelection } from "../../lib/pricing";

const MAX_BODY_BYTES = 12_288;
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
class BodyError extends Error {}
function response(status: number, payload: object) {
  return Response.json(payload, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...(status === 429 ? { "Retry-After": "600" } : {}),
    },
  });
}
async function readBody(request: Request): Promise<unknown> {
  if (!request.body) throw new BodyError();
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timeout = setTimeout(() => reject(new BodyError()), 5_000);
  });
  try {
    for (;;) {
      const { done, value } = await Promise.race([reader.read(), deadline]);
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new BodyError();
      }
      chunks.push(value);
    }
  } finally {
    clearTimeout(timeout);
    try {
      await reader.cancel();
    } finally {
      reader.releaseLock();
    }
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new BodyError();
  }
}

export function contactOrigin(): string {
  const url = new URL(
    process.env.CONTACT_ALLOWED_ORIGIN ||
      process.env.SITE_URL ||
      "https://bog.co.ir",
  );
  if (
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    (url.protocol !== "https:" &&
      !(
        url.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(url.hostname)
      ))
  )
    throw new Error("INVALID_CONTACT_ORIGIN");
  return url.origin;
}
export function contactClientKey(request: Request): string {
  // Our Nginx proxy appends the real peer as the final address; untrusted prefixes are ignored.
  const address =
    request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "";
  return createHash("sha256")
    .update(isIP(address) ? address : "unknown")
    .digest("hex");
}

export function createContactHandler(dependencies: {
  send: (message: ContactEmail) => Promise<void>;
  configured: () => boolean;
  origin: () => string;
  gate?: SubmissionGate;
  now?: () => number;
}) {
  const gate = dependencies.gate ?? new SubmissionGate();
  const now = dependencies.now ?? Date.now;
  return async function POST(request: Request): Promise<Response> {
    let expectedOrigin: string;
    try {
      expectedOrigin = dependencies.origin();
    } catch {
      return response(503, {
        code: "unavailable",
        message:
          "سرویس ارسال در دسترس نیست؛ از راه‌های تماس مستقیم استفاده کنید.",
      });
    }
    if (
      request.headers.get("origin") !== expectedOrigin ||
      request.headers.get("sec-fetch-site") === "cross-site"
    )
      return response(403, {
        code: "origin",
        message: "درخواست باید از فرم همین وب‌سایت ارسال شود.",
      });
    if (
      request.headers
        .get("content-type")
        ?.split(";")[0]
        .trim()
        .toLowerCase() !== "application/json"
    )
      return response(415, {
        code: "content_type",
        message: "قالب درخواست معتبر نیست.",
      });
    const clientKey = contactClientKey(request);
    if (!gate.allowAttempt(clientKey, now()))
      return response(429, {
        code: "rate_limit",
        message: "تعداد درخواست‌ها زیاد است؛ کمی بعد تلاش کنید.",
      });
    const length = request.headers.get("content-length");
    if (length && (!/^\d+$/.test(length) || Number(length) > MAX_BODY_BYTES))
      return response(413, {
        code: "size",
        message: "حجم اطلاعات فرم بیش از حد مجاز است.",
      });
    let data: Record<string, unknown>;
    try {
      const raw = await readBody(request);
      if (!raw || typeof raw !== "object" || Array.isArray(raw))
        throw new BodyError();
      data = raw as Record<string, unknown>;
    } catch {
      return response(400, {
        code: "body",
        message: "اطلاعات فرم قابل خواندن نیست.",
      });
    }
    const keys = new Set([
      "name",
      "phone",
      "email",
      "service",
      "message",
      "kind",
      "sourcePath",
      "website",
      "requestId",
      "estimate",
      "estimateConsent",
    ]);
    if (
      Object.keys(data).some((key) => !keys.has(key)) ||
      [
        "name",
        "phone",
        "email",
        "service",
        "message",
        "kind",
        "sourcePath",
        "website",
        "requestId",
      ].some((key) => typeof data[key] !== "string") ||
      !validContactKinds.includes(data.kind as ContactKind) ||
      !UUID.test(data.requestId as string) ||
      data.website !== "" ||
      !/^\/[a-z0-9/%_.-]*$/i.test(data.sourcePath as string) ||
      (data.sourcePath as string).startsWith("//") ||
      (data.sourcePath as string).length > 200 ||
      (data.name as string).length > 80 ||
      (data.phone as string).length > 20 ||
      (data.email as string).length > 254 ||
      (data.message as string).length > 2000
    )
      return response(400, {
        code: "validation",
        message:
          "اطلاعات فرم معتبر نیست؛ صفحه را تازه کرده و دوباره تلاش کنید.",
      });
    const kind = data.kind as ContactKind;
    const selection =
      data.estimate === undefined
        ? undefined
        : parsePricingSelection(data.estimate);
    if (
      (data.estimate !== undefined &&
        (!selection || data.estimateConsent !== true)) ||
      (data.estimate === undefined && data.estimateConsent !== undefined)
    )
      return response(422, {
        code: "estimate",
        message: "خلاصه برآورد معتبر نیست یا اجازه ارسال آن تأیید نشده است.",
      });
    const estimate = selection ? estimateProject(selection) : undefined;
    const values: ContactValues = {
      name: (data.name as string).trim(),
      phone: normalizeDigits(data.phone as string).replace(/[\s()-]/g, ""),
      email: (data.email as string).trim(),
      service: data.service as string,
      message: (data.message as string).trim().replace(/\r\n/g, "\n"),
    };
    const errors = validateContact(values, kind === "contact");
    if (
      Object.keys(errors).length ||
      values.phone.length > 20 ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(values.message)
    )
      return response(422, {
        code: "fields",
        errors,
        message: "لطفاً اطلاعات مشخص‌شده در فرم را اصلاح کنید.",
      });
    if (!dependencies.configured())
      return response(503, {
        code: "unavailable",
        message:
          "ارسال ایمیل فعلاً در دسترس نیست؛ اطلاعات شما ارسال نشده است. از راه‌های تماس مستقیم استفاده کنید.",
      });
    const requestId = data.requestId as string;
    const fingerprint = createHash("sha256")
      .update(
        JSON.stringify({
          kind,
          values,
          sourcePath: data.sourcePath,
          estimate: selection,
        }),
      )
      .digest("hex");
    const previous = gate.lookup(requestId, now());
    if (previous) {
      if (previous.fingerprint !== fingerprint)
        return response(409, {
          code: "changed",
          message:
            "اطلاعات این درخواست تغییر کرده است؛ فرم را دوباره باز کنید.",
        });
      if (previous.state === "accepted")
        return response(202, { requestId, status: "accepted" });
      return response(409, {
        code: previous.state === "pending" ? "pending" : "uncertain",
        requestId,
        message:
          previous.state === "pending"
            ? "این درخواست در حال ارسال است؛ لطفاً صبر کنید."
            : "وضعیت ارسال این درخواست نیاز به پیگیری دارد؛ پیش از ارسال دوباره با ما تماس بگیرید.",
      });
    }
    if (!gate.allow(clientKey, now()))
      return response(429, {
        code: "rate_limit",
        message:
          "تعداد درخواست‌ها زیاد است؛ چند دقیقه دیگر تلاش کنید یا با ما تماس بگیرید.",
      });
    gate.begin(requestId, fingerprint, now());
    try {
      await dependencies.send({
        kind,
        values,
        sourcePath: data.sourcePath as string,
        requestId,
        ...(estimate ? { estimate } : {}),
      });
      gate.finish(requestId, true);
      return response(202, { requestId, status: "accepted" });
    } catch {
      gate.finish(requestId, false);
      console.error("contact_delivery_not_confirmed", { requestId });
      return response(503, {
        code: "delivery",
        requestId,
        message:
          "ارسال ایمیل تأیید نشد. اطلاعات فرم حفظ شده است؛ برای پیگیری از راه‌های تماس مستقیم استفاده کنید.",
      });
    }
  };
}
