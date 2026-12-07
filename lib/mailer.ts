import nodemailer from "nodemailer";
import businessConfig from "@config/business.json";

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character] || character,
  );
}

export async function sendTransactionalEmail(options: {
  to: string | string[];
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  const SMTP_PORT = Number(process.env.SMTP_PORT || 465);

  if (
    !SMTP_HOST ||
    !SMTP_USER ||
    !SMTP_PASS ||
    !Number.isInteger(SMTP_PORT) ||
    SMTP_PORT < 1 ||
    SMTP_PORT > 65535
  ) {
    console.warn("Transactional email skipped: SMTP credentials not configured.");
    return { sent: false, reason: "smtp_not_configured" };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_PORT === 465,
      requireTLS: SMTP_PORT !== 465,
      auth: {
        user: SMTP_USER,
        pass:
          SMTP_HOST === "smtp.gmail.com"
            ? SMTP_PASS.replace(/\s/g, "")
            : SMTP_PASS,
      },
      connectionTimeout: 4_000,
      greetingTimeout: 4_000,
      socketTimeout: 8_000,
    });

    const htmlBody =
      options.html ||
      `<div style="font-family:Arial,sans-serif;color:#172b24;line-height:1.6"><p style="white-space:pre-wrap">${escapeHtml(options.text)}</p><hr style="border:none;border-top:1px solid #dde3dd;margin:20px 0"/><p style="font-size:12px;color:#59645c">${escapeHtml(businessConfig.brandName)} • ${escapeHtml(businessConfig.disclosures.independentAgency)}</p></div>`;

    await transporter.sendMail({
      from: SMTP_USER,
      to: options.to,
      replyTo: options.replyTo || businessConfig.supportEmail,
      subject: options.subject,
      text: options.text,
      html: htmlBody,
    });

    return { sent: true };
  } catch (error: any) {
    console.error("Transactional email delivery failed:", {
      code: typeof error?.code === "string" ? error.code : "UNKNOWN",
      command: typeof error?.command === "string" ? error.command : undefined,
    });
    return { sent: false, reason: "smtp_error" };
  }
}

export function getAgencyNotificationEmail(): string {
  return process.env.CONTACT_TO || businessConfig.notificationToEmail;
}
