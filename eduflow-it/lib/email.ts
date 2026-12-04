import "server-only";
import { Resend } from "resend";

export function appUrl(path = ""): string {
  const base =
    process.env.NEXT_PUBLIC_APP_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000");
  return `${base.replace(/\/$/, "")}${path}`;
}

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Branded HTML email in the EduFlow palette. */
export function renderEmail(opts: {
  heading: string;
  body: string;
  cta?: { label: string; href: string };
}): string {
  const cta = opts.cta
    ? `<p style="margin:24px 0 0"><a href="${opts.cta.href}" style="display:inline-block;background:#4600C0;color:#fff;text-decoration:none;padding:10px 22px;border-radius:9999px;font-weight:600;font-size:14px">${escape(opts.cta.label)}</a></p>`
    : "";
  return `<!doctype html><html lang="vi"><body style="margin:0;background:#F5F6FA;font-family:'Be Vietnam Pro',Arial,sans-serif;color:#1C1A24">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:20px;overflow:hidden">
<tr><td style="background:#1D0E5D;color:#fff;padding:16px 24px;font-weight:800;font-size:16px">EduFlow IT</td></tr>
<tr><td style="padding:24px">
<h1 style="margin:0 0 8px;font-size:20px;line-height:28px">${escape(opts.heading)}</h1>
<p style="margin:0;font-size:14px;line-height:22px;color:#494455;white-space:pre-line">${escape(opts.body)}</p>
${cta}
</td></tr></table>
<p style="font-size:12px;color:#7A7487">Email tự động từ EduFlow IT. Vui lòng không trả lời.</p>
</td></tr></table></body></html>`;
}

/**
 * Send one email. Without RESEND_API_KEY (demo/local) the message is logged
 * instead, so flows keep working end to end.
 */
export async function sendEmail(msg: {
  to: string[];
  subject: string;
  html: string;
}): Promise<void> {
  const to = msg.to.filter(Boolean);
  if (!to.length) return;
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) {
    console.info(`[email:skipped] "${msg.subject}" → ${to.length} người nhận`);
    return;
  }
  try {
    const { error } = await new Resend(key).emails.send({
      from,
      to,
      subject: msg.subject,
      html: msg.html,
    });
    if (error) console.error("[email:error]", error.message);
  } catch (err) {
    console.error("[email:error]", err);
  }
}
