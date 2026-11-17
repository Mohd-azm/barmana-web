import { validId, mediaRecord } from "@/server/cms/articles";
import { isMediaPublic, mediaSizes, readMedia } from "@/server/cms/media";
import { currentSession } from "@/server/cms/auth";
import { normalizeSlug } from "@/lib/cms/slug";
export const runtime = "nodejs";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; size: string }> },
) {
  const { id, size } = await params,
    variant = Number(size);
  if (!validId(id) || !mediaSizes.includes(variant as 480) || !mediaRecord(id))
    return new Response(null, { status: 404 });
  const publicMedia = isMediaPublic(id);
  const session = publicMedia ? null : await currentSession();
  if (!publicMedia && (!session || session.user.mustChangePassword))
    return new Response(null, {
      status: 404,
      headers: { "Cache-Control": "private, no-store" },
    });
  const data = await readMedia(id, variant);
  const filename = encodeURIComponent(
    (normalizeSlug(mediaRecord(id)!.title).slice(0, 100) || id) +
      `-${variant}.webp`,
  );
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "image/webp",
      "Content-Length": String(data.length),
      "Content-Disposition": `inline; filename="article-image.webp"; filename*=UTF-8''${filename}`,
      "Cache-Control": publicMedia
        ? "public, max-age=3600"
        : "private, no-store",
      "X-Content-Type-Options": "nosniff",
      Vary: "Cookie",
    },
  });
}
