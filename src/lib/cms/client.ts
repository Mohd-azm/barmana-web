export async function adminRequest<T>(
  path: string,
  csrf: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const multipart = typeof FormData !== "undefined" && body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`/api/admin/${path}`, {
      method,
      credentials: "same-origin",
      headers: {
        ...(method !== "GET" ? { "X-CSRF-Token": csrf } : {}),
        ...(!multipart && body !== undefined
          ? { "Content-Type": "application/json" }
          : {}),
      },
      body:
        body === undefined
          ? undefined
          : multipart
            ? (body as FormData)
            : JSON.stringify(body),
      signal: AbortSignal.timeout(multipart ? 45000 : 20000),
    });
  } catch {
    throw new Error(
      "ارتباط برقرار نشد. ورودی‌ها حفظ شده‌اند؛ دوباره تلاش کنید.",
    );
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "عملیات انجام نشد.");
  return data as T;
}
