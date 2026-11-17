import { CmsValidationError } from "@/lib/cms/document";
export async function boundedBody(
  request: Request,
  limit = 768 * 1024,
): Promise<Buffer> {
  if (Number(request.headers.get("content-length") || 0) > limit)
    throw new CmsValidationError("حجم درخواست بیش از حد مجاز است.", 413);
  if (!request.body) return Buffer.alloc(0);
  const reader = request.body.getReader(),
    parts: Uint8Array[] = [];
  let total = 0;
  const deadline = setTimeout(() => reader.cancel("timeout"), 20000);
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) {
        await reader.cancel();
        throw new CmsValidationError("حجم درخواست بیش از حد مجاز است.", 413);
      }
      parts.push(value);
    }
  } finally {
    clearTimeout(deadline);
    reader.releaseLock();
  }
  return Buffer.concat(parts);
}
export async function jsonBody(
  request: Request,
  limit?: number,
): Promise<Record<string, unknown>> {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    throw new CmsValidationError("نوع درخواست معتبر نیست.", 415);
  try {
    const value = JSON.parse(
      (await boundedBody(request, limit)).toString("utf8"),
    );
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw new Error();
    return value;
  } catch (error) {
    if (error instanceof CmsValidationError) throw error;
    throw new CmsValidationError("ساختار درخواست معتبر نیست.", 400);
  }
}
export const cmsJson = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
      Vary: "Cookie",
    },
  });
export function cmsError(error: unknown) {
  if (error instanceof CmsValidationError)
    return cmsJson({ error: error.message }, error.status);
  // Only the error class is logged: no content, passwords, SQL, local paths or stack traces.
  console.error(
    "CMS request failed",
    error instanceof Error ? error.name : "UnknownError",
  );
  return cmsJson(
    {
      error:
        "عملیات انجام نشد؛ دوباره تلاش کنید. در صورت تکرار با مدیر فنی تماس بگیرید.",
    },
    500,
  );
}
