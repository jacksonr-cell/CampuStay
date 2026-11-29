import nodemailer from 'nodemailer';

const DEFAULT_RECIPIENT_EMAIL = 'jacksonkipchumba001@gmail.com';
const DEFAULT_RECIPIENT_PHONE = '+254706181466';
const DEFAULT_SENDER_NAME = 'CampusStay Verification Desk';
const DEFAULT_SENDER_EMAIL = 'onboarding@resend.dev';
const DEFAULT_WEBHOOK_URL = '';
const RESEND_API_URL = 'https://api.resend.com/emails';
const RESEND_SMTP_HOST = 'smtp.resend.com';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type EmailDeliveryProvider = 'resend' | 'resend-smtp' | 'unconfigured';

export interface EmailDispatchOutcome {
  emailSent: boolean;
  provider: EmailDeliveryProvider;
  messageId?: string;
  errorCode?: string;
  note: string;
}

export interface AlertDispatchOutcome {
  webhookSent: boolean;
  whatsappSent: boolean;
}

export interface NotificationPayload {
  id: string;
  name: string;
  email: string;
  phone?: string;
  topic: string;
  message: string;
  targetEmail?: string;
}

export interface DispatchDependencies {
  fetchImpl?: typeof fetch;
  createSmtpTransport?: typeof nodemailer.createTransport;
  env?: NodeJS.ProcessEnv;
}

export function getRecipientConfig(env: NodeJS.ProcessEnv = process.env): {
  recipientEmail: string;
  recipientPhone: string;
} {
  const recipientEmail = (env.CONTACT_RECIPIENT_EMAIL || DEFAULT_RECIPIENT_EMAIL).trim();
  const recipientPhone = (env.CONTACT_RECIPIENT_PHONE || DEFAULT_RECIPIENT_PHONE).trim();
  return {
    recipientEmail: EMAIL_REGEX.test(recipientEmail) ? recipientEmail : DEFAULT_RECIPIENT_EMAIL,
    recipientPhone: recipientPhone || DEFAULT_RECIPIENT_PHONE
  };
}

export function getWebhookUrl(env: NodeJS.ProcessEnv = process.env): string {
  return (env.NOTIFICATION_WEBHOOK_URL ?? DEFAULT_WEBHOOK_URL).trim();
}

function stripHeaderControls(value: string): string {
  return value.replace(/[\r\n<>"]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function getSenderConfig(env: NodeJS.ProcessEnv = process.env): {
  senderName: string;
  senderEmail: string;
  fromAddress: string;
  isSandboxSender: boolean;
} {
  const explicitCombined = (env.RESEND_FROM || '').replace(/[\r\n]/g, '').trim();
  if (explicitCombined) {
    const match = explicitCombined.match(/^(.*)<([^<>@\s]+@[^<>@\s]+\.[^<>@\s]+)>$/);
    if (match) {
      const parsedName = stripHeaderControls(match[1]) || DEFAULT_SENDER_NAME;
      const parsedEmail = match[2].trim();
      return {
        senderName: parsedName,
        senderEmail: parsedEmail,
        fromAddress: `${parsedName} <${parsedEmail}>`,
        isSandboxSender: parsedEmail.toLowerCase().endsWith('@resend.dev')
      };
    }
    if (EMAIL_REGEX.test(explicitCombined)) {
      const senderName = stripHeaderControls(env.RESEND_FROM_NAME || DEFAULT_SENDER_NAME) || DEFAULT_SENDER_NAME;
      return {
        senderName,
        senderEmail: explicitCombined,
        fromAddress: `${senderName} <${explicitCombined}>`,
        isSandboxSender: explicitCombined.toLowerCase().endsWith('@resend.dev')
      };
    }
  }

  const rawEmail = (env.RESEND_FROM_EMAIL || env.EMAIL_FROM || DEFAULT_SENDER_EMAIL).trim();
  const senderEmail = EMAIL_REGEX.test(rawEmail) ? rawEmail : DEFAULT_SENDER_EMAIL;
  const senderName = stripHeaderControls(env.RESEND_FROM_NAME || DEFAULT_SENDER_NAME) || DEFAULT_SENDER_NAME;

  return {
    senderName,
    senderEmail,
    fromAddress: `${senderName} <${senderEmail}>`,
    isSandboxSender: senderEmail.toLowerCase().endsWith('@resend.dev')
  };
}

export function getResendSmtpConfig(env: NodeJS.ProcessEnv = process.env): {
  configured: boolean;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  rejectedNonResendHost?: string;
} {
  const rawHost = (env.SMTP_HOST || '').trim();
  const rawPass = (env.SMTP_PASS || '').trim();
  const rawUser = (env.SMTP_USER || '').trim();
  const wantsSmtp =
    Boolean(rawHost) ||
    Boolean(rawPass) ||
    (env.EMAIL_TRANSPORT || '').trim().toLowerCase() === 'smtp';

  if (!wantsSmtp) {
    return {
      configured: false,
      host: RESEND_SMTP_HOST,
      port: 465,
      secure: true,
      user: 'resend',
      pass: ''
    };
  }

  const host = rawHost || RESEND_SMTP_HOST;
  if (host.toLowerCase() !== RESEND_SMTP_HOST) {
    return {
      configured: false,
      host,
      port: 465,
      secure: true,
      user: 'resend',
      pass: '',
      rejectedNonResendHost: host
    };
  }

  const port = parseInt(env.SMTP_PORT || '465', 10) || 465;
  const secure = port === 465;
  const user = rawUser || 'resend';
  const pass = rawPass || (env.RESEND_API_KEY || '').trim();

  return {
    configured: Boolean(pass),
    host,
    port,
    secure,
    user,
    pass
  };
}

export function getEmailConfigStatus(env: NodeJS.ProcessEnv = process.env): {
  resendApiConfigured: boolean;
  resendSmtpConfigured: boolean;
  emailConfigured: boolean;
  provider: EmailDeliveryProvider;
  isSandboxSender: boolean;
  webhookConfigured: boolean;
  whatsappConfigured: boolean;
} {
  const resendApiConfigured = Boolean((env.RESEND_API_KEY || '').trim());
  const smtpCfg = getResendSmtpConfig(env);
  const senderCfg = getSenderConfig(env);

  let provider: EmailDeliveryProvider = 'unconfigured';
  if (resendApiConfigured && (env.EMAIL_TRANSPORT || '').trim().toLowerCase() !== 'smtp') {
    provider = 'resend';
  } else if (smtpCfg.configured) {
    provider = 'resend-smtp';
  } else if (resendApiConfigured) {
    provider = 'resend';
  }

  return {
    resendApiConfigured,
    resendSmtpConfigured: smtpCfg.configured,
    emailConfigured: resendApiConfigured || smtpCfg.configured,
    provider,
    isSandboxSender: senderCfg.isSandboxSender,
    webhookConfigured: Boolean(getWebhookUrl(env)),
    whatsappConfigured: Boolean(
      (env.WHATSAPP_TOKEN || '').trim() && (env.WHATSAPP_PHONE_NUMBER_ID || '').trim()
    )
  };
}

export function redactSensitiveText(input: string): string {
  return String(input || '')
    .replace(/\bre_[A-Za-z0-9_]+\b/g, '[REDACTED_RESEND_KEY]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/https?:\/\/[^:\s/]+:[^@\s/]+@/gi, 'https://[REDACTED]@');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildEmailBodies(
  payload: NotificationPayload,
  recipientEmail: string,
  recipientPhone: string
): {
  subject: string;
  textBody: string;
  htmlBody: string;
  replyTo?: string;
} {
  const cleanTopic = stripHeaderControls(payload.topic || 'Notification');
  const cleanName = stripHeaderControls(payload.name || 'Visitor');
  const subject = `[CampusStay] ${cleanTopic} — from ${cleanName}`;
  const candidateEmail = (payload.email || '').trim();
  const replyTo = EMAIL_REGEX.test(candidateEmail) ? candidateEmail : undefined;

  const textBody = [
    `New CampusStay Notification (${payload.id})`,
    `--------------------------------------------`,
    `From: ${payload.name} <${payload.email || 'Not provided'}>`,
    payload.phone ? `Phone / WhatsApp: ${payload.phone}` : null,
    `Topic: ${payload.topic}`,
    ``,
    `Details:`,
    payload.message,
    ``,
    `--------------------------------------------`,
    `Verification Desk: ${recipientEmail} · ${recipientPhone}`
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  const htmlBody = `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;padding:20px;background:#1A1C18;color:#F4EFE6;border-radius:12px;">
      <p style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#C9894B;margin:0 0 8px;">CampusStay Verification &amp; Contact Desk</p>
      <h2 style="margin:0 0 16px;font-size:20px;color:#F4EFE6;">${escapeHtml(payload.topic)}</h2>
      <p style="margin:4px 0;font-size:13px;"><strong>From:</strong> ${escapeHtml(payload.name)} (${escapeHtml(payload.email || 'Not provided')})</p>
      ${
        payload.phone
          ? `<p style="margin:4px 0;font-size:13px;"><strong>Phone / WhatsApp:</strong> ${escapeHtml(payload.phone)}</p>`
          : ''
      }
      <p style="margin:4px 0 16px;font-size:12px;color:#B8B1A5;">Reference ID: ${escapeHtml(payload.id)}</p>
      <div style="padding:14px;background:#242722;border-radius:8px;font-size:14px;line-height:1.5;white-space:pre-wrap;">${escapeHtml(payload.message)}</div>
      <p style="margin:16px 0 0;font-size:11px;color:#B8B1A5;">Desk: ${escapeHtml(recipientEmail)} · ${escapeHtml(recipientPhone)}</p>
    </div>
  `;

  return { subject, textBody, htmlBody, replyTo };
}

export async function sendViaResendApi(
  payload: NotificationPayload,
  deps: DispatchDependencies = {}
): Promise<EmailDispatchOutcome> {
  const env = deps.env || process.env;
  const fetchImpl = deps.fetchImpl || fetch;
  const apiKey = (env.RESEND_API_KEY || '').trim();
  const { recipientEmail, recipientPhone } = getRecipientConfig(env);
  const recipient = payload.targetEmail && EMAIL_REGEX.test(payload.targetEmail.trim())
    ? payload.targetEmail.trim()
    : recipientEmail;

  if (!apiKey) {
    return {
      emailSent: false,
      provider: 'unconfigured',
      errorCode: 'RESEND_API_KEY_MISSING',
      note: `Saved to Verification Desk for ${recipient}; configure RESEND_API_KEY in server environment variables to send email via Resend.`
    };
  }

  const sender = getSenderConfig(env);
  const { subject, textBody, htmlBody, replyTo } = buildEmailBodies(
    payload,
    recipientEmail,
    recipientPhone
  );

  try {
    const res = await fetchImpl(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: sender.fromAddress,
        to: [recipient],
        ...(replyTo ? { reply_to: replyTo } : {}),
        subject,
        text: textBody,
        html: htmlBody
      }),
      signal: AbortSignal.timeout(8000)
    });

    const data = (await res.json().catch(() => ({}))) as {
      id?: string;
      name?: string;
      message?: string;
      statusCode?: number;
    };

    if (res.ok) {
      return {
        emailSent: true,
        provider: 'resend',
        messageId: data.id,
        note: `Email sent to ${recipient} via Resend.`
      };
    }

    const safeReason = redactSensitiveText(
      data.message || data.name || `HTTP ${res.status}`
    );
    console.error(`[CampusStay Email] Resend API rejected delivery (${res.status}): ${safeReason}`);

    return {
      emailSent: false,
      provider: 'resend',
      errorCode: data.name || `HTTP_${res.status}`,
      note: `Resend API delivery failed (${res.status}): ${safeReason}`
    };
  } catch (err: any) {
    const safeMsg = redactSensitiveText(err?.message || 'Network or timeout error');
    console.error(`[CampusStay Email] Resend API request error: ${safeMsg}`);
    return {
      emailSent: false,
      provider: 'resend',
      errorCode: 'RESEND_NETWORK_ERROR',
      note: `Resend API request failed: ${safeMsg}`
    };
  }
}

export async function sendViaResendSmtp(
  payload: NotificationPayload,
  deps: DispatchDependencies = {}
): Promise<EmailDispatchOutcome> {
  const env = deps.env || process.env;
  const createTransport = deps.createSmtpTransport || nodemailer.createTransport;
  const { recipientEmail, recipientPhone } = getRecipientConfig(env);
  const recipient = payload.targetEmail && EMAIL_REGEX.test(payload.targetEmail.trim())
    ? payload.targetEmail.trim()
    : recipientEmail;
  const smtpCfg = getResendSmtpConfig(env);

  if (smtpCfg.rejectedNonResendHost) {
    const msg = `Unsupported SMTP host "${smtpCfg.rejectedNonResendHost}"; only Resend SMTP (${RESEND_SMTP_HOST}) is permitted.`;
    console.warn(`[CampusStay Email] ${msg}`);
    return {
      emailSent: false,
      provider: 'unconfigured',
      errorCode: 'UNSUPPORTED_SMTP_PROVIDER',
      note: msg
    };
  }

  if (!smtpCfg.configured) {
    return {
      emailSent: false,
      provider: 'unconfigured',
      errorCode: 'RESEND_SMTP_NOT_CONFIGURED',
      note: `Saved to Verification Desk for ${recipient}; Resend SMTP credentials are not configured.`
    };
  }

  const sender = getSenderConfig(env);
  const { subject, textBody, htmlBody, replyTo } = buildEmailBodies(
    payload,
    recipientEmail,
    recipientPhone
  );

  try {
    const transporter = createTransport({
      host: smtpCfg.host,
      port: smtpCfg.port,
      secure: smtpCfg.secure,
      auth: {
        user: smtpCfg.user,
        pass: smtpCfg.pass
      }
    });

    const info = await transporter.sendMail({
      from: sender.fromAddress,
      to: recipient,
      ...(replyTo ? { replyTo } : {}),
      subject,
      text: textBody,
      html: htmlBody
    });

    return {
      emailSent: true,
      provider: 'resend-smtp',
      messageId: info?.messageId,
      note: `Email sent to ${recipient} via Resend SMTP.`
    };
  } catch (err: any) {
    const safeMsg = redactSensitiveText(err?.message || 'SMTP transport error');
    console.error(`[CampusStay Email] Resend SMTP dispatch error: ${safeMsg}`);
    return {
      emailSent: false,
      provider: 'resend-smtp',
      errorCode: 'RESEND_SMTP_ERROR',
      note: `Resend SMTP delivery failed: ${safeMsg}`
    };
  }
}

export async function dispatchEmailNotification(
  payload: NotificationPayload,
  deps: DispatchDependencies = {}
): Promise<EmailDispatchOutcome> {
  const env = deps.env || process.env;
  const { recipientEmail } = getRecipientConfig(env);
  const recipient = payload.targetEmail && EMAIL_REGEX.test(payload.targetEmail.trim())
    ? payload.targetEmail.trim()
    : recipientEmail;

  const preferSmtp = (env.EMAIL_TRANSPORT || '').trim().toLowerCase() === 'smtp';
  const smtpCfg = getResendSmtpConfig(env);
  const hasResendApi = Boolean((env.RESEND_API_KEY || '').trim());

  if (preferSmtp && smtpCfg.configured) {
    const smtpResult = await sendViaResendSmtp(payload, deps);
    if (smtpResult.emailSent || !hasResendApi) {
      return smtpResult;
    }
  }

  if (hasResendApi) {
    const apiResult = await sendViaResendApi(payload, deps);
    if (apiResult.emailSent) {
      return apiResult;
    }
    if (smtpCfg.configured) {
      const smtpFallback = await sendViaResendSmtp(payload, deps);
      if (smtpFallback.emailSent) {
        return smtpFallback;
      }
    }
    return apiResult;
  }

  if (smtpCfg.configured || smtpCfg.rejectedNonResendHost) {
    return sendViaResendSmtp(payload, deps);
  }

  return {
    emailSent: false,
    provider: 'unconfigured',
    errorCode: 'RESEND_NOT_CONFIGURED',
    note: `Saved to Verification Desk for ${recipient}; set RESEND_API_KEY in server environment variables to send email via Resend.`
  };
}

export async function dispatchRealtimeAlerts(
  payload: NotificationPayload,
  deps: DispatchDependencies = {}
): Promise<AlertDispatchOutcome> {
  const env = deps.env || process.env;
  const fetchImpl = deps.fetchImpl || fetch;
  const { recipientPhone } = getRecipientConfig(env);
  let webhookSent = false;
  let whatsappSent = false;

  const webhookUrl = getWebhookUrl(env);
  if (webhookUrl) {
    try {
      const parsed = new URL(webhookUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        const res = await fetchImpl(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: `New CampusStay Alert (${payload.id}) — ${payload.topic}\nFrom: ${payload.name} (${payload.email}${
              payload.phone ? `, ${payload.phone}` : ''
            })\n${payload.message}`
          }),
          signal: AbortSignal.timeout(3000)
        });
        webhookSent = res.ok;
      }
    } catch (err: any) {
      console.warn(`[CampusStay Webhook] Alert skipped: ${redactSensitiveText(err?.message || 'error')}`);
      webhookSent = false;
    }
  }

  const waToken = (env.WHATSAPP_TOKEN || '').trim();
  const waPhoneId = (env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  if (waToken && waPhoneId) {
    try {
      const targetWa = recipientPhone.replace(/[^0-9]/g, '');
      const res = await fetchImpl(
        `https://graph.facebook.com/v20.0/${encodeURIComponent(waPhoneId)}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${waToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: targetWa,
            type: 'text',
            text: {
              body: `CampusStay Alert (${payload.topic}) from ${payload.name} (${payload.email}${
                payload.phone ? `, ${payload.phone}` : ''
              }): ${payload.message}`
            }
          }),
          signal: AbortSignal.timeout(3500)
        }
      );
      whatsappSent = res.ok;
    } catch (err: any) {
      console.warn(`[CampusStay WhatsApp] Alert skipped: ${redactSensitiveText(err?.message || 'error')}`);
      whatsappSent = false;
    }
  }

  return { webhookSent, whatsappSent };
}

export async function notifyDeskInBackground(
  payload: NotificationPayload,
  deps: DispatchDependencies = {}
): Promise<{ email: EmailDispatchOutcome; alerts: AlertDispatchOutcome }> {
  try {
    const [email, alerts] = await Promise.all([
      dispatchEmailNotification(payload, deps),
      dispatchRealtimeAlerts(payload, deps)
    ]);
    return { email, alerts };
  } catch (err: any) {
    const safeMsg = redactSensitiveText(err?.message || 'Unexpected notification error');
    console.warn(`[CampusStay Notifications] Background dispatch skipped: ${safeMsg}`);
    return {
      email: {
        emailSent: false,
        provider: 'unconfigured',
        errorCode: 'BACKGROUND_NOTIFICATION_ERROR',
        note: safeMsg
      },
      alerts: { webhookSent: false, whatsappSent: false }
    };
  }
}
