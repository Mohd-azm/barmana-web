import "server-only";
import nodemailer from "nodemailer";
import { companyContact } from "../../content/company-profile";
import { renderContactEmail, type ContactEmail } from "./email-template";

let transporter: ReturnType<typeof nodemailer.createTransport> | undefined;
export function mailIsConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS &&
    process.env.CONTACT_MAIL_ENABLED === "true",
  );
}
export async function sendContactEmail(input: ContactEmail): Promise<void> {
  if (!mailIsConfigured()) throw new Error("MAIL_NOT_CONFIGURED");
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT ?? "587");
    if (!Number.isInteger(port) || port < 1 || port > 65535)
      throw new Error("INVALID_SMTP_PORT");
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      requireTLS: port !== 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      tls: {
        minVersion: "TLSv1.2",
        rejectUnauthorized: true,
        ...(process.env.SMTP_TLS_SERVERNAME
          ? { servername: process.env.SMTP_TLS_SERVERNAME }
          : {}),
      },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
      disableFileAccess: true,
      disableUrlAccess: true,
      logger: false,
      debug: false,
    });
  }
  const content = renderContactEmail(input);
  const recipient = "azmtechshop@gmail.com";
  const sender = process.env.CONTACT_MAIL_FROM || companyContact.email;
  if (![companyContact.email, "barmana-webforms@bog.co.ir"].includes(sender))
    throw new Error("INVALID_CONTACT_SENDER");
  const result = await transporter.sendMail({
    from: { name: "بارمانا", address: sender },
    to: recipient,
    ...(input.values.email
      ? { replyTo: { name: input.values.name, address: input.values.email } }
      : {}),
    envelope: { from: sender, to: [recipient] },
    messageId: `<contact-${input.requestId}@bog.co.ir>`,
    headers: {
      "X-Barmana-Request-ID": input.requestId,
      "Auto-Submitted": "auto-generated",
    },
    ...content,
  });
  if (!result.accepted?.includes(recipient))
    throw new Error("MAIL_NOT_ACCEPTED");
}
