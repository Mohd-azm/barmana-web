import { configuredSiteUrl } from "@/lib/metadata";

export function localCmsOrigin(): string | null {
  const raw = process.env.CMS_ORIGIN || "";
  if (
    process.env.CMS_ALLOW_LOCAL_HTTP !== "true" ||
    !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(raw)
  )
    return null;
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
}
// Redirect destinations must never inherit a client-controlled Host or forwarded
// header. The only exception is an explicitly configured loopback test origin.
export function cmsRedirectOrigin(): string {
  return localCmsOrigin() || configuredSiteUrl()!.href;
}
