import { Router } from 'express';
import { and, desc, eq, gte } from 'drizzle-orm';
import { db } from '../../../db/index.ts';
import { auditLogs } from '../../../db/schema.ts';
import { requireAdmin, requireAuth } from '../../../middleware/auth.ts';
import {
  type EmailDeliveryProvider,
  dispatchEmailNotification,
  dispatchRealtimeAlerts,
  getEmailConfigStatus,
  getRecipientConfig
} from '../utils/notifications.ts';
import { createRateLimiter } from '../../../middleware/rateLimit.ts';

export const contactRouter = Router();

const contactSubmitLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 20,
  keyPrefix: 'contact_submit',
  message: 'Too many contact submissions. Please wait a few minutes before sending another message.'
});

export interface ContactDispatchResult {
  id: string;
  recipientEmail: string;
  recipientPhone: string;
  persisted: boolean;
  emailSent: boolean;
  emailProvider: EmailDeliveryProvider;
  messageId?: string;
  webhookSent: boolean;
  whatsappSent: boolean;
  note: string;
  createdAt: string;
}

contactRouter.get('/', (_req, res) => {
  const { recipientEmail, recipientPhone } = getRecipientConfig();
  const status = getEmailConfigStatus();

  res.json({
    success: true,
    data: {
      recipientEmail,
      recipientPhone,
      emailConfigured: status.emailConfigured,
      smtpConfigured: status.resendSmtpConfigured,
      provider: status.provider,
      isSandboxSender: status.isSandboxSender,
      webhookConfigured: status.webhookConfigured
    }
  });
});

contactRouter.get('/notifications', requireAuth, requireAdmin, async (_req, res) => {
  const { recipientEmail } = getRecipientConfig();

  try {
    const rows = await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.entityType, 'ContactMessage'))
      .orderBy(desc(auditLogs.timestamp))
      .limit(15);

    res.json({
      success: true,
      count: rows.length,
      data: rows.map((row) => {
        const firstWord = (row.actorName || 'Visitor').trim().split(/\s+/)[0] || 'Visitor';
        const cleanTopic = (row.action || 'CONTACT: Enquiry').replace(/^CONTACT:\s*/i, '');
        return {
          id: row.id,
          senderLabel: firstWord,
          topic: cleanTopic,
          recipientEmail,
          timestamp: row.timestamp.toISOString()
        };
      })
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to load contact notifications' });
  }
});

contactRouter.post('/', contactSubmitLimiter, async (req, res) => {
  const { recipientEmail, recipientPhone } = getRecipientConfig();

  try {
    const name = String(req.body?.name || '').trim().slice(0, 120);
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 180);
    const phone = String(req.body?.phone || '').trim().slice(0, 40) || undefined;
    const topic = String(req.body?.topic || 'Student housing enquiry').trim().slice(0, 140);
    const message = String(req.body?.message || '').trim().slice(0, 3000);

    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        error: 'Name, email address, and message are required.'
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        error: 'Please enter a valid email address.'
      });
    }

    const detailsText = `${name} (${email}${phone ? ` · ${phone}` : ''}) wrote: ${message}`;
    const duplicateWindowStart = new Date(Date.now() - 60_000);
    try {
      const recentMatches = await db
        .select()
        .from(auditLogs)
        .where(
          and(
            eq(auditLogs.entityType, 'ContactMessage'),
            eq(auditLogs.actorUid, email),
            eq(auditLogs.action, `CONTACT: ${topic}`),
            gte(auditLogs.timestamp, duplicateWindowStart)
          )
        )
        .limit(5);

      if (recentMatches.some((row) => row.details === detailsText)) {
        return res.status(409).json({
          success: false,
          error: 'This exact enquiry was already submitted moments ago. Our Verification Desk has received it.'
        });
      }
    } catch {
      // Allow submission to proceed if duplicate pre-check query is unavailable
    }

    const id = `msg-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    let persisted = false;

    try {
      await db.insert(auditLogs).values({
        id,
        actorUid: email,
        actorName: name,
        action: `CONTACT: ${topic}`,
        entityType: 'ContactMessage',
        entityId: recipientEmail,
        details: detailsText
      });
      persisted = true;
    } catch (dbErr: any) {
      console.error('Contact DB log error:', dbErr?.message || 'Database write failed');
    }

    const [emailOutcome, alertOutcome] = await Promise.all([
      dispatchEmailNotification({ id, name, email, phone, topic, message }),
      dispatchRealtimeAlerts({ id, name, email, phone, topic, message })
    ]);

    const result: ContactDispatchResult = {
      id,
      recipientEmail,
      recipientPhone,
      persisted,
      emailSent: emailOutcome.emailSent,
      emailProvider: emailOutcome.provider,
      ...(emailOutcome.messageId ? { messageId: emailOutcome.messageId } : {}),
      webhookSent: alertOutcome.webhookSent,
      whatsappSent: alertOutcome.whatsappSent,
      note: emailOutcome.note,
      createdAt: new Date().toISOString()
    };

    res.status(201).json({
      success: true,
      data: result,
      message: emailOutcome.emailSent
        ? `Message sent to ${recipientEmail} via Resend and logged for follow-up.`
        : `Message saved to the Verification Desk for ${recipientEmail}.`
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || 'Unable to submit enquiry right now.'
    });
  }
});

