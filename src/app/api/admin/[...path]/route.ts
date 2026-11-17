import {
  changePassword,
  checkOrigin,
  login,
  logout,
  requireSession,
  setSessionCookie,
} from "@/server/cms/auth";
import {
  authors,
  deleteTaxonomy,
  getArticle,
  listArticles,
  revisions,
  restoreDeletedArticle,
  restoreRevision,
  saveArticle,
  saveTaxonomy,
  softDeleteArticle,
  taxonomy,
  validId,
} from "@/server/cms/articles";
import {
  deleteMedia,
  listMedia,
  updateMedia,
  uploadMedia,
} from "@/server/cms/media";
import { boundedBody, cmsError, cmsJson, jsonBody } from "@/server/cms/http";
import { CmsValidationError } from "@/lib/cms/document";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function handle(
  request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  try {
    const { path } = await params,
      [resource, id, action] = path;
    if (
      path.length > 3 ||
      (id &&
        !["login", "password", "logout", "me"].includes(resource) &&
        !validId(id))
    )
      throw new CmsValidationError("مسیر پیدا نشد.", 404);
    if (
      resource === "login" &&
      path.length === 1 &&
      request.method === "POST"
    ) {
      checkOrigin(request);
      const data = await jsonBody(request, 4096);
      if (
        typeof data.username !== "string" ||
        typeof data.password !== "string"
      )
        throw new CmsValidationError("نام کاربری و رمز عبور را وارد کنید.");
      const session = await login(data.username.toLowerCase(), data.password);
      await setSessionCookie(session.token);
      return cmsJson({ ok: true });
    }
    const session = await requireSession(
      request,
      ["password", "logout", "me"].includes(resource),
    );
    if (resource === "me" && path.length === 1 && request.method === "GET")
      return cmsJson(session);
    if (
      resource === "logout" &&
      path.length === 1 &&
      request.method === "POST"
    ) {
      await logout();
      return cmsJson({ ok: true });
    }
    if (
      resource === "password" &&
      path.length === 1 &&
      request.method === "POST"
    ) {
      const body = await jsonBody(request, 4096);
      const next = await changePassword(
        session.user.id,
        body.current as string,
        body.password as string,
      );
      await setSessionCookie(next.token);
      return cmsJson({ ok: true, csrfToken: next.csrfToken });
    }
    if (resource === "authors" && request.method === "GET" && !id)
      return cmsJson(authors());
    if (resource === "taxonomy") {
      if (request.method === "GET" && !id) return cmsJson(taxonomy());
      if (request.method === "POST" && !id)
        return cmsJson(saveTaxonomy(await jsonBody(request)), 201);
      if (request.method === "PUT" && id && !action)
        return cmsJson(saveTaxonomy(await jsonBody(request), id));
      if (request.method === "DELETE" && id && !action) {
        deleteTaxonomy(id);
        return cmsJson({ ok: true });
      }
    }
    if (resource === "articles") {
      if (request.method === "GET" && !id)
        return cmsJson(
          listArticles(
            new URL(request.url).searchParams.get("trash") === "true",
            new URL(request.url).searchParams.get("kind") === "news"
              ? "news"
              : "article",
          ),
        );
      if (request.method === "GET" && id && !action) {
        const a = getArticle(id);
        if (!a) throw new CmsValidationError("مقاله پیدا نشد.", 404);
        return cmsJson(a);
      }
      if (request.method === "GET" && id && action === "revisions")
        return cmsJson(revisions(id));
      if (request.method === "POST" && !id)
        return cmsJson(
          saveArticle(await jsonBody(request), session.user.id),
          201,
        );
      if (request.method === "PUT" && id && !action)
        return cmsJson(
          saveArticle(await jsonBody(request), session.user.id, id),
        );
      if (request.method === "DELETE" && id && !action) {
        const body = await jsonBody(request);
        softDeleteArticle(id, session.user.id, Number(body.version));
        return cmsJson({ ok: true });
      }
      if (request.method === "POST" && id && action === "restore") {
        restoreDeletedArticle(id);
        return cmsJson(getArticle(id));
      }
      if (request.method === "POST" && id && action === "revisions") {
        const body = await jsonBody(request);
        return cmsJson(
          restoreRevision(
            id,
            String(body.revisionId),
            session.user.id,
            Number(body.version),
          ),
        );
      }
    }
    if (resource === "media") {
      if (request.method === "GET" && !id) return cmsJson(listMedia());
      if (request.method === "POST" && !id) {
        if (
          !request.headers
            .get("content-type")
            ?.startsWith("multipart/form-data;")
        )
          throw new CmsValidationError("نوع درخواست معتبر نیست.", 415);
        const body = await boundedBody(request, 10 * 1024 * 1024 + 65536);
        const form = await new Response(new Uint8Array(body), {
          headers: { "Content-Type": request.headers.get("content-type")! },
        }).formData();
        const file = form.get("file");
        if (!(file instanceof File))
          throw new CmsValidationError("فایل تصویر را انتخاب کنید.");
        return cmsJson(
          await uploadMedia(Buffer.from(await file.arrayBuffer())),
          201,
        );
      }
      if (request.method === "PUT" && id && !action)
        return cmsJson(updateMedia(id, await jsonBody(request)));
      if (request.method === "DELETE" && id && !action) {
        await deleteMedia(id);
        return cmsJson({ ok: true });
      }
    }
    throw new CmsValidationError("روش یا مسیر درخواست پشتیبانی نمی‌شود.", 405);
  } catch (error) {
    return cmsError(error);
  }
}
export { handle as GET, handle as POST, handle as PUT, handle as DELETE };
