import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  dispatchEmailNotification,
  dispatchRealtimeAlerts,
  getEmailConfigStatus,
  getRecipientConfig,
  getResendSmtpConfig,
  getSenderConfig,
  getWebhookUrl,
  notifyDeskInBackground,
  redactSensitiveText,
  sendViaResendApi,
  sendViaResendSmtp
} from '../campus-connect/server/utils/notifications.ts';

test('Recipient config reads CONTACT_RECIPIENT_EMAIL and CONTACT_RECIPIENT_PHONE', () => {
  const custom = getRecipientConfig({
    CONTACT_RECIPIENT_EMAIL: 'desk@campusstay.co.ke',
    CONTACT_RECIPIENT_PHONE: '+254711000222'
  } as NodeJS.ProcessEnv);

  assert.equal(custom.recipientEmail, 'desk@campusstay.co.ke');
  assert.equal(custom.recipientPhone, '+254711000222');

  const fallback = getRecipientConfig({} as NodeJS.ProcessEnv);
  assert.equal(fallback.recipientEmail, 'jacksonkipchumba001@gmail.com');
  assert.equal(fallback.recipientPhone, '+254706181466');
});

test('Sender config supports configurable sender name/email and detects verified domain vs sandbox', () => {
  const sandbox = getSenderConfig({} as NodeJS.ProcessEnv);
  assert.equal(sandbox.senderName, 'CampusStay Verification Desk');
  assert.equal(sandbox.senderEmail, 'onboarding@resend.dev');
  assert.equal(sandbox.fromAddress, 'CampusStay Verification Desk <onboarding@resend.dev>');
  assert.equal(sandbox.isSandboxSender, true);

  const prod = getSenderConfig({
    RESEND_FROM_NAME: 'CampusStay Alerts\r\nBcc: attacker@evil.test',
    RESEND_FROM_EMAIL: 'notifications@campusstay.co.ke'
  } as NodeJS.ProcessEnv);
  assert.equal(prod.senderEmail, 'notifications@campusstay.co.ke');
  assert.ok(!prod.fromAddress.includes('\r') && !prod.fromAddress.includes('\n'));
  assert.equal(prod.isSandboxSender, false);
});

test('Direct Resend API integration sends properly formatted contact email and never leaks API key', async () => {
  let capturedUrl = '';
  let capturedHeaders: Record<string, string> = {};
  let capturedBody: Record<string, any> = {};

  const fakeFetch: typeof fetch = async (input, init) => {
    capturedUrl = String(input);
    capturedHeaders = (init?.headers || {}) as Record<string, string>;
    capturedBody = JSON.parse(String(init?.body || '{}'));
    return new Response(JSON.stringify({ id: 'email_test_123' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  };

  const env = {
    RESEND_API_KEY: 're_test_secret_value_12345',
    RESEND_FROM_NAME: 'CampusStay Desk',
    RESEND_FROM_EMAIL: 'notifications@campusstay.co.ke',
    CONTACT_RECIPIENT_EMAIL: 'desk@campusstay.co.ke',
    CONTACT_RECIPIENT_PHONE: '+254706181466'
  } as NodeJS.ProcessEnv;

  const outcome = await dispatchEmailNotification(
    {
      id: 'msg-contact-1',
      name: 'Jane Wanjiku',
      email: 'jane@uonbi.ac.ke',
      phone: '+254722111222',
      topic: 'Student housing enquiry',
      message: 'Is <Madaraka> studio available?'
    },
    { fetchImpl: fakeFetch, env }
  );

  assert.equal(capturedUrl, 'https://api.resend.com/emails');
  assert.equal(capturedHeaders.Authorization, 'Bearer re_test_secret_value_12345');
  assert.equal(capturedBody.from, 'CampusStay Desk <notifications@campusstay.co.ke>');
  assert.deepEqual(capturedBody.to, ['desk@campusstay.co.ke']);
  assert.equal(capturedBody.reply_to, 'jane@uonbi.ac.ke');
  assert.ok(capturedBody.html.includes('&lt;Madaraka&gt;'));

  assert.equal(outcome.emailSent, true);
  assert.equal(outcome.provider, 'resend');
  assert.equal(outcome.messageId, 'email_test_123');
  assert.ok(!JSON.stringify(outcome).includes('re_test_secret_value_12345'));
});

test('Resend API error handling captures failure safely and redacts any secret tokens', async () => {
  const failingFetch: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        statusCode: 403,
        name: 'validation_error',
        message: 'Token re_live_should_never_leak failed with Bearer secret_token_abc'
      }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    );

  const outcome = await sendViaResendApi(
    {
      id: 'msg-fail-1',
      name: 'Test User',
      email: 'test@example.com',
      topic: 'Test',
      message: 'Testing failure'
    },
    {
      fetchImpl: failingFetch,
      env: { RESEND_API_KEY: 're_live_should_never_leak' } as NodeJS.ProcessEnv
    }
  );

  assert.equal(outcome.emailSent, false);
  assert.equal(outcome.provider, 'resend');
  assert.equal(outcome.errorCode, 'validation_error');
  assert.ok(!outcome.note.includes('re_live_should_never_leak'));
  assert.ok(!outcome.note.includes('secret_token_abc'));
  assert.ok(redactSensitiveText('Bearer abc123 re_999xyz').includes('[REDACTED]'));
});

test('Resend SMTP is used only when configured and rejects non-Resend SMTP hosts like Gmail', async () => {
  const nonResend = getResendSmtpConfig({
    SMTP_HOST: 'smtp.gmail.com',
    SMTP_USER: 'someone@gmail.com',
    SMTP_PASS: 'app-password'
  } as NodeJS.ProcessEnv);
  assert.equal(nonResend.configured, false);
  assert.equal(nonResend.rejectedNonResendHost, 'smtp.gmail.com');

  const rejectedOutcome = await sendViaResendSmtp(
    {
      id: 'msg-smtp-reject',
      name: 'Student',
      email: 's@example.com',
      topic: 'Inquiry',
      message: 'Hello'
    },
    {
      env: {
        SMTP_HOST: 'smtp.gmail.com',
        SMTP_USER: 'someone@gmail.com',
        SMTP_PASS: 'app-password'
      } as NodeJS.ProcessEnv
    }
  );
  assert.equal(rejectedOutcome.emailSent, false);
  assert.equal(rejectedOutcome.errorCode, 'UNSUPPORTED_SMTP_PROVIDER');

  let sentMailArgs: any = null;
  let transportOpts: any = null;
  const fakeCreateTransport = ((opts: any) => {
    transportOpts = opts;
    return {
      sendMail: async (mail: any) => {
        sentMailArgs = mail;
        return { messageId: 'smtp_msg_456' };
      }
    };
  }) as any;

  const smtpOutcome = await dispatchEmailNotification(
    {
      id: 'msg-smtp-ok',
      name: 'Landlord Test',
      email: 'landlord@example.com',
      topic: 'Landlord KYC Verification Submitted',
      message: 'Uploaded deed proof.'
    },
    {
      createSmtpTransport: fakeCreateTransport,
      env: {
        EMAIL_TRANSPORT: 'smtp',
        SMTP_HOST: 'smtp.resend.com',
        SMTP_PORT: '465',
        SMTP_USER: 'resend',
        SMTP_PASS: 're_smtp_key_only'
      } as NodeJS.ProcessEnv
    }
  );

  assert.equal(transportOpts.host, 'smtp.resend.com');
  assert.equal(transportOpts.port, 465);
  assert.equal(transportOpts.secure, true);
  assert.equal(transportOpts.auth.user, 'resend');
  assert.equal(sentMailArgs.to, 'jacksonkipchumba001@gmail.com');
  assert.equal(smtpOutcome.emailSent, true);
  assert.equal(smtpOutcome.provider, 'resend-smtp');
  assert.equal(smtpOutcome.messageId, 'smtp_msg_456');
});

test('Transactional notifications and optional NOTIFICATION_WEBHOOK_URL work cleanly together', async () => {
  const calls: string[] = [];
  const fakeFetch: typeof fetch = async (input) => {
    calls.push(String(input));
    if (String(input).includes('api.resend.com')) {
      return new Response(JSON.stringify({ id: 'tx_resend_1' }), { status: 200 });
    }
    return new Response('ok', { status: 200 });
  };

  // Safe empty-string default when NOTIFICATION_WEBHOOK_URL is missing or whitespace
  assert.equal(getWebhookUrl({} as NodeJS.ProcessEnv), '');
  assert.equal(getWebhookUrl({ NOTIFICATION_WEBHOOK_URL: '' } as NodeJS.ProcessEnv), '');
  assert.equal(getWebhookUrl({ NOTIFICATION_WEBHOOK_URL: '   ' } as NodeJS.ProcessEnv), '');

  const noWebhookCalls: string[] = [];
  const trackingFetch: typeof fetch = async (input) => {
    noWebhookCalls.push(String(input));
    if (String(input).includes('api.resend.com')) {
      return new Response(JSON.stringify({ id: 'resend_without_webhook_1' }), { status: 200 });
    }
    return new Response('ok', { status: 200 });
  };

  // Optional webhook unset or empty: skips webhook without error while Resend email works normally
  const noWebhookResult = await notifyDeskInBackground(
    { id: 'tx-1', name: 'A', email: 'a@b.com', topic: 'Inquiry', message: 'Hi' },
    {
      fetchImpl: trackingFetch,
      env: { RESEND_API_KEY: 're_tx_key', NOTIFICATION_WEBHOOK_URL: '' } as NodeJS.ProcessEnv
    }
  );
  assert.equal(noWebhookResult.email.emailSent, true);
  assert.equal(noWebhookResult.email.provider, 'resend');
  assert.equal(noWebhookResult.alerts.webhookSent, false);
  assert.equal(noWebhookResult.alerts.whatsappSent, false);
  assert.deepEqual(noWebhookCalls, ['https://api.resend.com/emails']);

  // Transactional notification with Resend API + optional webhook
  const txResult = await notifyDeskInBackground(
    {
      id: 'tx-2',
      name: 'Student A',
      email: 'student@example.com',
      topic: 'New Viewing Inquiry — Madaraka Studio',
      message: 'Move-in: May 2026'
    },
    {
      fetchImpl: fakeFetch,
      env: {
        RESEND_API_KEY: 're_tx_key',
        NOTIFICATION_WEBHOOK_URL: 'https://hooks.example.test/campusstay'
      } as NodeJS.ProcessEnv
    }
  );

  assert.equal(txResult.email.emailSent, true);
  assert.equal(txResult.email.provider, 'resend');
  assert.equal(txResult.alerts.webhookSent, true);
  assert.ok(calls.includes('https://api.resend.com/emails'));
  assert.ok(calls.includes('https://hooks.example.test/campusstay'));
});

test('Security & provider hygiene: zero FormSubmit/Gmail provider code and zero frontend secret exposure', () => {
  const notificationsCode = fs.readFileSync(
    path.resolve(process.cwd(), 'src/campus-connect/server/utils/notifications.ts'),
    'utf8'
  );
  assert.ok(!/formsubmit/i.test(notificationsCode), 'Must not include FormSubmit provider');
  assert.ok(!/gmail app password/i.test(notificationsCode), 'Must not include Gmail SMTP provider');

  const statusUnconfigured = getEmailConfigStatus({} as NodeJS.ProcessEnv);
  assert.equal(statusUnconfigured.emailConfigured, false);
  assert.equal(statusUnconfigured.provider, 'unconfigured');
  assert.equal(statusUnconfigured.webhookConfigured, false);

  const clientCode = fs.readFileSync(
    path.resolve(process.cwd(), 'src/campus-connect/api/client.ts'),
    'utf8'
  );
  assert.ok(!/RESEND_API_KEY|SMTP_PASS|WHATSAPP_TOKEN/.test(clientCode));
});
