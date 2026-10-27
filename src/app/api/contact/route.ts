import "server-only";
import { createContactHandler, contactOrigin } from "@/server/contact/handler";
import { mailIsConfigured, sendContactEmail } from "@/server/contact/mail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = createContactHandler({
  send: sendContactEmail,
  configured: mailIsConfigured,
  origin: contactOrigin,
});
